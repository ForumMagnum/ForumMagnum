import { invalidatePostPageCache } from '@/server/postPageCache/invalidatePostPageCache';
import schema from "@/lib/collections/users/newSchema";
import { parseCommentNotificationFilter } from "@/lib/collections/users/commentNotificationFilter";
import { isElasticEnabled } from "@/lib/instanceSettings";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { userCanDo, userOwns } from "@/lib/vulcan-users/permissions";
import { updateCountOfReferencesOnOtherCollectionsAfterCreate, updateCountOfReferencesOnOtherCollectionsAfterUpdate } from "@/server/callbacks/countOfReferenceCallbacks";
import { approveUnreviewedSubmissionsOnApproval, changeDisplayNameRateLimit, clearKarmaChangeBatchOnSettingsChange, createRecombeeUser, handleSetShortformPost, makeFirstUserAdminAndApproved, maybeSendVerificationEmail, newAlignmentUserMoveShortform, newAlignmentUserSendPMAsync, reindexDeletedUserContent, sendWelcomingPM, subscribeOnSignup, syncProfileUpdatedAt, updateDisplayName, updateUserMayTriggerReview, updatingPostAudio, userEditBannedCallbacksAsync, userEditChangeDisplayNameCallbacksAsync, userEditDeleteContentCallbacksAsync, usersEditCheckEmail, closeReviewTriggerModeratorActionsOnReview, validateNarrationSettings } from "@/server/callbacks/userCallbackFunctions";
import { getIdForNewDocument, createInitialRevisionsForEditableFields, reuploadImagesIfEditableFieldsChanged, uploadImagesInEditableFields, notifyUsersOfNewPingbackMentions, createRevisionsForEditableFields, runInitialRevisionCallbacks } from "@/server/editor/make_editable_callbacks";
import { logFieldChanges } from "@/server/fieldChanges";
import { elasticSyncDocument } from "@/server/search/elastic/elasticCallbacks";
import { backgroundTask } from "@/server/utils/backgroundTask";
import { validateAndStoreMailgunValidation } from "@/server/mailgun/mailgunValidations";
import { runSlugCreateBeforeCallback, runSlugUpdateBeforeCallback } from "@/server/utils/slugUtil";
import { getCreatableGraphQLFields, getUpdatableGraphQLFields } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { makeGqlCreateMutation, makeGqlUpdateMutation } from "@/server/vulcan-lib/apollo-server/helpers";
import { getLegacyCreateCallbackProps, getLegacyUpdateCallbackProps, insertAndReturnCreateAfterProps, runFieldOnCreateCallbacks, runFieldOnUpdateCallbacks, updateAndReturnDocument, dataToModifier, modifierToData } from '@/server/vulcan-lib/mutators';
import gql from "graphql-tag";
import { isFrontpageStartingAgeHoursOption } from "@/lib/scoring";
import cloneDeep from "lodash/cloneDeep";

function newCheck() {
  return true;
}

function validateCommentNotificationFilter(filter: string | null | undefined) {
  if (filter === null || filter === undefined) return;
  const result = parseCommentNotificationFilter(filter);
  if (!result.valid) throw new Error(result.error);
}

function validateFrontpageStartingAgeHours(hours: number | null | undefined) {
  if (hours === null || hours === undefined) return;
  if (!isFrontpageStartingAgeHoursOption(hours)) {
    throw new Error(`Invalid frontpageStartingAgeHours: ${hours}`);
  }
}

function editCheck(user: DbUser | null, document: DbUser) {
  if (!user || !document)
    return false;

  if (userCanDo(user, 'alignment.sidebar'))
    return true

  // OpenCRUD backwards compatibility
  return userOwns(user, document)
    ? userCanDo(user, ['user.update.own', 'users.edit.own'])
    : userCanDo(user, ['user.update.all', 'users.edit.all']);
}

export async function createUser({ data }: CreateUserInput, context: ResolverContext) {
  const documentId = getIdForNewDocument(data);

  const callbackProps = await getLegacyCreateCallbackProps('Users', {
    context,
    data,
    schema,
  });

  data = callbackProps.document;

  data = await runFieldOnCreateCallbacks(schema, data, callbackProps);

  data = await runSlugCreateBeforeCallback(callbackProps);

  data = await createInitialRevisionsForEditableFields({
    documentId,
    doc: data,
    props: callbackProps,
  });

  data = await makeFirstUserAdminAndApproved(data, context);

  const dataWithId = { ...data, _id: documentId };
  const afterCreateProperties = await insertAndReturnCreateAfterProps(dataWithId, 'Users', callbackProps);
  let documentWithId = afterCreateProperties.document;

  documentWithId = await runInitialRevisionCallbacks({
    newDoc: documentWithId,
    props: afterCreateProperties,
  });

  await updateCountOfReferencesOnOtherCollectionsAfterCreate('Users', documentWithId);

  const asyncProperties = {
    ...afterCreateProperties,
    document: documentWithId,
    newDocument: documentWithId,
  };

  createRecombeeUser(asyncProperties, context.forumType);

  if (isElasticEnabled()) {
    backgroundTask(elasticSyncDocument('Users', documentWithId._id));
  }

  await subscribeOnSignup(documentWithId, context.forumType);
  await sendWelcomingPM(documentWithId, context);

  uploadImagesInEditableFields({
    newDoc: documentWithId,
    props: asyncProperties,
  });

  if (documentWithId.email) {
    backgroundTask(
      validateAndStoreMailgunValidation({
        email: documentWithId.email,
        sourceUserId: documentWithId._id,
      }),
    );
  }

  return documentWithId;
}

export async function updateUser({ selector, data }: { data: UpdateUserDataInput | Partial<DbUser>, selector: SelectorInput }, context: ResolverContext) {
  const { currentUser, Users } = context;

  // Save the original mutation (before callbacks add more changes to it) for
  // logging in FieldChanges
  const origData = cloneDeep(data);

  const {
    documentSelector: userSelector,
    updateCallbackProperties,
  } = await getLegacyUpdateCallbackProps('Users', { selector, context, data, schema });

  const { oldDocument } = updateCallbackProperties;

  validateCommentNotificationFilter(data.commentNotificationFilter);
  validateFrontpageStartingAgeHours(data.frontpageStartingAgeHours);
  await changeDisplayNameRateLimit(updateCallbackProperties);
  validateNarrationSettings(updateCallbackProperties);

  data = await runFieldOnUpdateCallbacks(schema, data, updateCallbackProperties);

  data = await runSlugUpdateBeforeCallback(updateCallbackProperties);

  await updateDisplayName(data, updateCallbackProperties);

  data = await createRevisionsForEditableFields({
    docData: data,
    props: updateCallbackProperties,
  });

  let modifier = dataToModifier(data);

  maybeSendVerificationEmail(modifier, oldDocument, context.forumType);
  modifier = clearKarmaChangeBatchOnSettingsChange(modifier, oldDocument);
  modifier = await usersEditCheckEmail(modifier, oldDocument, context.forumType);
  modifier = syncProfileUpdatedAt(modifier, oldDocument);

  data = modifierToData(modifier);
  let updatedDocument = await updateAndReturnDocument(data, Users, userSelector, context);

  updatedDocument = await notifyUsersOfNewPingbackMentions({
    newDoc: updatedDocument,
    props: updateCallbackProperties,
  });

  await updateCountOfReferencesOnOtherCollectionsAfterUpdate('Users', updatedDocument, oldDocument);

  updateUserMayTriggerReview(updateCallbackProperties);
  await userEditDeleteContentCallbacksAsync(updateCallbackProperties);

  await approveUnreviewedSubmissionsOnApproval(updatedDocument, oldDocument, context);
  await handleSetShortformPost(updatedDocument, oldDocument, context);
  await updatingPostAudio(updatedDocument, oldDocument, context.forumType);
  await userEditChangeDisplayNameCallbacksAsync(updatedDocument, oldDocument, context);
  if (
    updatedDocument.displayName !== oldDocument.displayName
    || updatedDocument.profileImageId !== oldDocument.profileImageId
    || updatedDocument.slug !== oldDocument.slug
    || updatedDocument.deleted !== oldDocument.deleted
    || updatedDocument.moderationStyle !== oldDocument.moderationStyle
    || updatedDocument.moderationGuidelines?.html !== oldDocument.moderationGuidelines?.html
  ) {
    // Every post page shows the name and avatar of the post's authors,
    // coauthors and commenters (deleted users render as anonymous), and the
    // author's moderation guidelines above the comment form.
    await invalidatePostPageCache(await context.repos.posts.getPostIdsWhereUserAppears(updatedDocument._id));
  }
  userEditBannedCallbacksAsync(updatedDocument, oldDocument, context);
  await newAlignmentUserSendPMAsync(updatedDocument, oldDocument, context);
  await newAlignmentUserMoveShortform(updatedDocument, oldDocument, context);

  reuploadImagesIfEditableFieldsChanged({
    newDoc: updatedDocument,
    props: updateCallbackProperties,
  });

  if (isElasticEnabled()) {
    backgroundTask(elasticSyncDocument('Users', updatedDocument._id));
  }

  await reindexDeletedUserContent(updatedDocument, oldDocument, context);

  backgroundTask(closeReviewTriggerModeratorActionsOnReview(updatedDocument, oldDocument, context));

  backgroundTask(logFieldChanges({ currentUser, collection: Users, oldDocument, data: origData }));

  return updatedDocument;
}

export const createUserGqlMutation = makeGqlCreateMutation('Users', createUser, {
  newCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'Users', rawResult, context)
});

export const updateUserGqlMutation = makeGqlUpdateMutation('Users', updateUser, {
  editCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'Users', rawResult, context)
});




export const graphqlUserTypeDefs = gql`
  input CreateUserDataInput ${
    getCreatableGraphQLFields(schema)
  }

  input CreateUserInput {
    data: CreateUserDataInput!
  }
  
  input UpdateUserDataInput ${
    getUpdatableGraphQLFields(schema)
  }

  input UpdateUserInput {
    selector: SelectorInput!
    data: UpdateUserDataInput!
  }
  
  type UserOutput {
    data: User
  }

  extend type Mutation {
    createUser(data: CreateUserDataInput!): UserOutput
    updateUser(selector: SelectorInput!, data: UpdateUserDataInput!): UserOutput
  }
`;
