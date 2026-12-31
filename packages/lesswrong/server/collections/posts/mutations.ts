import { getPingbackTargetPostIds, invalidatePostPageCache } from '@/server/postPageCache/invalidatePostPageCache';
import { canUserEditPostMetadata, removeLineBreaksFromPostTitle, userIsPostGroupOrganizer } from "@/lib/collections/posts/helpers";
import { postStatuses } from "@/lib/collections/posts/constants";
import schema from "@/lib/collections/posts/newSchema";
import { userCanPost } from "@/lib/collections/users/helpers";
import { isEAForum, isElasticEnabled } from "@/lib/instanceSettings";
import { sanitizeRejectionReason } from "@/lib/utils/sanitize";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { userOwns } from "@/lib/vulcan-users/permissions";
import { moveToAFUpdatesUserAFKarma } from "@/server/callbacks/alignment-forum/callbacks";
import { updateCountOfReferencesOnOtherCollectionsAfterCreate, updateCountOfReferencesOnOtherCollectionsAfterUpdate } from "@/server/callbacks/countOfReferenceCallbacks";
import { addLinkSharingKey, addReferrerToPost, applyNewPostTags, checkRecentRepost, clearCourseEndTime, eventUpdatedNotifications, extractSocialPreviewImage, fixEventStartAndEndTimes, lwPostsNewUpvoteOwnPost, notifyUsersAddedAsCoauthors, notifyUsersAddedAsPostCoauthors, oldPostsLastCommentedAt, onEditAddLinkSharingKey, onPostPublished, postsNewDefaultLocation, postsNewDefaultTypes, postsNewPostRelation, postsNewRateLimit, postsNewUserApprovedStatus, postsUndraftRateLimit, removeFrontpageDate, removeRedraftNotifications, resetDialogueMatches, resetPostApprovedDate, sendEAFCuratedAuthorsNotification, sendLWAFPostCurationEmails, sendNewPublishedDialogueMessageNotifications, sendPostApprovalNotifications, sendPostSharedWithUserNotifications, maybeSendRejectionPM, sendUsersSharedOnPostNotifications, setPostUndraftedFields, syncTagRelevance, triggerReviewForNewPostIfNeeded, updatedPostMaybeTriggerReview, updatePostEmbeddingsOnChange, updatePostShortform, updateRecombeePost, updateUserNotesOnPostDraft, updateUserNotesOnPostRejection, maybeCreateAutomatedContentEvaluation, purgeCurationEmailQueueWhenUncurating } from "@/server/callbacks/postCallbackFunctions";
import { sendAlignmentSubmissionApprovalNotifications } from "@/server/callbacks/sharedCallbackFunctions";
import { getIdForNewDocument, createInitialRevisionsForEditableFields, reuploadImagesIfEditableFieldsChanged, uploadImagesInEditableFields, notifyUsersOfNewPingbackMentions, createRevisionsForEditableFields, runInitialRevisionCallbacks, notifyUsersOfPingbackMentions } from "@/server/editor/make_editable_callbacks";
import { hasEmbeddingsForRecommendations } from "@/server/embeddings";
import { maybeAutoFrontpagePost } from "@/server/frontpageClassifier/predictions";
import { logFieldChanges } from "@/server/fieldChanges";
import { handleCrosspostUpdate } from "@/server/fmCrosspost/crosspost";
import { rehostPostMetaImages } from "@/server/scripts/convertImagesToCloudinary";
import { elasticSyncDocument, elasticSyncPostAndItsSequences, elasticSyncPostComments } from "@/server/search/elastic/elasticCallbacks";
import { backgroundTask } from "@/server/utils/backgroundTask";
import { runSlugCreateBeforeCallback, runSlugUpdateBeforeCallback } from "@/server/utils/slugUtil";
import { getCreatableGraphQLFields, getUpdatableGraphQLFields } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { makeGqlCreateMutation, makeGqlUpdateMutation } from "@/server/vulcan-lib/apollo-server/helpers";
import { getLegacyCreateCallbackProps, getLegacyUpdateCallbackProps, insertAndReturnCreateAfterProps, runFieldOnCreateCallbacks, runFieldOnUpdateCallbacks, updateAndReturnDocument, assignUserIdToData, dataToModifier, modifierToData } from '@/server/vulcan-lib/mutators';
import gql from "graphql-tag";
import cloneDeep from "lodash/cloneDeep";

const postCountsForCoauthoredPostCount = (post: DbPost) => (
  !post.draft && !post.rejected && post.status === postStatuses.STATUS_APPROVED
);

const getUniqueCoauthorUserIds = (post: DbPost) => [...new Set(post.coauthorUserIds ?? [])];

const updateCoauthoredPostCounts = async (context: ResolverContext, userIds: string[], increment: 1 | -1) => {
  if (!userIds.length) {
    return;
  }

  await context.Users.rawUpdateMany(
    { _id: { $in: userIds } },
    { $inc: { coauthoredPostCount: increment } },
  );
};

const updateCoauthoredPostCountsAfterPostUpdate = async (
  context: ResolverContext,
  updatedDocument: DbPost,
  oldDocument: DbPost,
) => {
  const oldCoauthorIds = postCountsForCoauthoredPostCount(oldDocument) ? getUniqueCoauthorUserIds(oldDocument) : [];
  const newCoauthorIds = postCountsForCoauthoredPostCount(updatedDocument) ? getUniqueCoauthorUserIds(updatedDocument) : [];
  const oldCoauthorIdSet = new Set(oldCoauthorIds);
  const newCoauthorIdSet = new Set(newCoauthorIds);
  const removedCoauthorIds = oldCoauthorIds.filter((userId) => !newCoauthorIdSet.has(userId));
  const addedCoauthorIds = newCoauthorIds.filter((userId) => !oldCoauthorIdSet.has(userId));

  await updateCoauthoredPostCounts(context, removedCoauthorIds, -1);
  await updateCoauthoredPostCounts(context, addedCoauthorIds, 1);
};


async function newCheck(user: DbUser | null, document: CreatePostDataInput | null, context: ResolverContext) {
  if (!user || !document) return false;

  await postsNewRateLimit(document, user, context);

  return userCanPost(user)
};

async function editCheck(user: DbUser|null, document: DbPost|null, context: ResolverContext, previewDocument: DbPost) {
  if (!user || !document) return false;

  await postsUndraftRateLimit(document, previewDocument, user, context);

  // If the user doesn't have posting permissions, don't let them edit posts at all
  // This prevents them from publishing previously-made draft posts, etc.
  if (!userCanPost(user)) {
    return false;
  }

  // For rejected posts owned by the user, allow redrafting.
  // Technically this lets someone edit the contents if they do it in the same operation,
  // but that's more annoying to prevent and I don't expect too many cases of that.
  // (Also it only matters when doing moderation.)
  if (userOwns(user, document) && document.rejected) {
    const isRedrafting = !document.draft && previewDocument.draft;
    if (!isRedrafting) {
      return false;
    }
  }

  return canUserEditPostMetadata(user, document) || await userIsPostGroupOrganizer(user, document, context)
  // note: we can probably get rid of the userIsPostGroupOrganizer call since that's now covered in canUserEditPostMetadata, but the implementation is slightly different and isn't otherwise part of the PR that restrutured canUserEditPostMetadata
}

export async function createPost({ data }: { data: CreatePostDataInput & { _id?: string }}, context: ResolverContext) {
  const { currentUser } = context;
  const documentId = getIdForNewDocument(data);

  // rejectedReason is rendered raw on the public /moderation page; sanitize on
  // every write so a compromised mod account can't produce stored XSS.
  if (data.rejectedReason != null) {
    data.rejectedReason = sanitizeRejectionReason(data.rejectedReason);
  }

  if (data.title != null) {
    data.title = removeLineBreaksFromPostTitle(data.title);
  }

  const callbackProps = await getLegacyCreateCallbackProps('Posts', {
    context,
    data,
    schema,
  });

  assignUserIdToData(data, currentUser, schema);

  data = callbackProps.document;

  data = await runFieldOnCreateCallbacks(schema, data, callbackProps);

  data = await runSlugCreateBeforeCallback(callbackProps);

  // former createBefore
  data = addReferrerToPost(data, callbackProps);

  data = await createInitialRevisionsForEditableFields({
    documentId,
    doc: data,
    props: callbackProps,
  });

  data = await checkRecentRepost(data, currentUser, context);
  data = await postsNewDefaultLocation(data, currentUser, context);
  data = await postsNewDefaultTypes(data, currentUser, context);
  data = await postsNewUserApprovedStatus(data, currentUser, context);
  data = await fixEventStartAndEndTimes(data);
  data = addLinkSharingKey(data);  

  const dataWithId = { ...data, _id: documentId };
  const afterCreateProperties = await insertAndReturnCreateAfterProps(dataWithId, 'Posts', callbackProps);
  let documentWithId = afterCreateProperties.document;

  // former createAfter callbacks
  if (!documentWithId.authorIsUnreviewed && !documentWithId.draft) {
    backgroundTask(onPostPublished(documentWithId, context));
  }
  documentWithId = await applyNewPostTags(documentWithId, afterCreateProperties);
  // documentWithId = await createNewJargonTermsCallback(documentWithId, afterCreateProperties);

  documentWithId = await runInitialRevisionCallbacks({
    newDoc: documentWithId,
    props: afterCreateProperties,
  });

  documentWithId = await notifyUsersOfPingbackMentions({
    newDoc: documentWithId,
    props: afterCreateProperties,
  });

  await updateCountOfReferencesOnOtherCollectionsAfterCreate('Posts', documentWithId);

  // former newAfter callbacks
  documentWithId = await lwPostsNewUpvoteOwnPost(documentWithId, afterCreateProperties);
  documentWithId = postsNewPostRelation(documentWithId, afterCreateProperties);
  documentWithId = await extractSocialPreviewImage(documentWithId, afterCreateProperties);

  const asyncProperties = {
    ...afterCreateProperties,
    document: documentWithId,
    newDocument: documentWithId,
  };

  // former createAsync callbacks
  await notifyUsersAddedAsPostCoauthors(asyncProperties);
  await triggerReviewForNewPostIfNeeded(asyncProperties);

  if (isElasticEnabled()) {
    backgroundTask(elasticSyncDocument('Posts', documentWithId._id));
  }

  // former newAsync callbacks
  await sendUsersSharedOnPostNotifications(documentWithId, context);
  if (hasEmbeddingsForRecommendations()) {
    await updatePostEmbeddingsOnChange(documentWithId, context);

    if (!documentWithId.draft) {
      await maybeAutoFrontpagePost(documentWithId._id, context);
    }
  }

  await rehostPostMetaImages(documentWithId);

  uploadImagesInEditableFields({
    newDoc: documentWithId,
    props: asyncProperties,
  });

  // A cached 404 may exist for this ID from requests that preceded creation.
  // Drafts don't appear in pingback lists; a published post now does on the
  // pages of the posts it links to.
  await invalidatePostPageCache([
    documentWithId._id,
    ...(documentWithId.draft ? [] : getPingbackTargetPostIds(documentWithId.pingbacks)),
  ]);

  return documentWithId;
}

interface UpdatePostArgs {
  data: UpdatePostDataInput | Partial<DbPost>;
  selector: SelectorInput;
}

interface UpdatePostResult {
  updatedDocument: DbPost;
  crosspostUpdateWarning: string | null;
}

async function updatePostWithCrosspostWarning({ selector, data }: UpdatePostArgs, context: ResolverContext): Promise<UpdatePostResult> {
  const { currentUser, Posts } = context;

  // rejectedReason is rendered raw on the public /moderation page; sanitize on
  // every write so a compromised mod account can't produce stored XSS.
  if (data.rejectedReason != null) {
    data.rejectedReason = sanitizeRejectionReason(data.rejectedReason);
  }

  if (data.title != null) {
    data.title = removeLineBreaksFromPostTitle(data.title);
  }

  // Save the original mutation (before callbacks add more changes to it) for
  // logging in FieldChanges
  const origData = cloneDeep(data);

  const {
    documentSelector: postSelector,
    updateCallbackProperties,
  } = await getLegacyUpdateCallbackProps('Posts', { selector, context, data, schema });

  const { oldDocument } = updateCallbackProperties;

  data = await runFieldOnUpdateCallbacks(schema, data, updateCallbackProperties);

  data = await runSlugUpdateBeforeCallback(updateCallbackProperties);

  // former updateBefore callbacks
  await checkRecentRepost(updateCallbackProperties.newDocument, currentUser, context);
  data = setPostUndraftedFields(data, updateCallbackProperties);
  data = onEditAddLinkSharingKey(data, updateCallbackProperties);

  data = await createRevisionsForEditableFields({
    docData: data,
    props: updateCallbackProperties,
  });

  // Explicitly don't assign back to partial post here, since it returns the value fetched from the database
  // TODO: that above comment might be wrong, i'm confused about what's supposed to be happening here
  // TODO TODO: I'm still confused
  // This has to be done _after_ the new revision is created
  const crosspostUpdateResult = await handleCrosspostUpdate(context, data, updateCallbackProperties);
  data = crosspostUpdateResult.data;

  let modifier = dataToModifier(data);
  modifier = clearCourseEndTime(modifier, oldDocument);
  modifier = removeFrontpageDate(modifier, oldDocument);
  modifier = resetPostApprovedDate(modifier, oldDocument);

  data = modifierToData(modifier);
  let updatedDocument = await updateAndReturnDocument(data, Posts, postSelector, context);

  // former updateAfter callbacks
  updatedDocument = await syncTagRelevance(updatedDocument, updateCallbackProperties);
  updatedDocument = await resetDialogueMatches(updatedDocument, updateCallbackProperties);
  // updatedDocument = await createNewJargonTermsCallback(updatedDocument, updateCallbackProperties);

  updatedDocument = await notifyUsersOfNewPingbackMentions({
    newDoc: updatedDocument,
    props: updateCallbackProperties,
  });

  await updateCountOfReferencesOnOtherCollectionsAfterUpdate('Posts', updatedDocument, oldDocument);
  await updateCoauthoredPostCountsAfterPostUpdate(context, updatedDocument, oldDocument);

  // former updateAsync callbacks
  await eventUpdatedNotifications(updateCallbackProperties);
  await notifyUsersAddedAsCoauthors(updateCallbackProperties);
  await updatePostEmbeddingsOnChange(updatedDocument, context, updateCallbackProperties.oldDocument);
  await updatedPostMaybeTriggerReview(updateCallbackProperties);
  await maybeSendRejectionPM(updateCallbackProperties);
  await updateUserNotesOnPostDraft(updateCallbackProperties);
  await updateUserNotesOnPostRejection(updateCallbackProperties);
  await updateRecombeePost(updateCallbackProperties);

  // former editAsync callbacks
  await moveToAFUpdatesUserAFKarma(updatedDocument, oldDocument);
  sendPostApprovalNotifications(updatedDocument, oldDocument, context);
  await sendNewPublishedDialogueMessageNotifications(updatedDocument, oldDocument, context);
  await removeRedraftNotifications(updatedDocument, oldDocument, context);

  if (isEAForum()) { // TODO UNGATE - LW should probably adopt this
    await sendEAFCuratedAuthorsNotification(updatedDocument, oldDocument, context);
  }

  await sendLWAFPostCurationEmails(updatedDocument, oldDocument, context);
  await purgeCurationEmailQueueWhenUncurating(updatedDocument, oldDocument);

  await sendPostSharedWithUserNotifications(updatedDocument, oldDocument, context);
  await sendAlignmentSubmissionApprovalNotifications(updatedDocument, oldDocument, context);
  await updatePostShortform(updatedDocument, oldDocument, context);
  await extractSocialPreviewImage(updatedDocument, updateCallbackProperties);
  await oldPostsLastCommentedAt(updatedDocument, context);  

  reuploadImagesIfEditableFieldsChanged({
    newDoc: updatedDocument,
    props: updateCallbackProperties,
  });

  if (isElasticEnabled()) {
    backgroundTask(elasticSyncPostAndItsSequences(updatedDocument._id));
    if (postVisibilityChanged(oldDocument, updatedDocument)) {
      backgroundTask(elasticSyncPostComments(updatedDocument._id));
    }
    if (!!oldDocument.hideAuthor !== !!updatedDocument.hideAuthor && updatedDocument.userId) {
      backgroundTask(elasticSyncDocument('Users', updatedDocument.userId));
    }
  }

  backgroundTask(logFieldChanges({ currentUser, collection: Posts, oldDocument, data: origData }));
  backgroundTask(maybeCreateAutomatedContentEvaluation(updatedDocument, oldDocument, context));

  // Drafts don't appear in pingback lists, so a post that was and remains a
  // draft affects no other page.
  const pingbackTargetPostIds = (oldDocument.draft && updatedDocument.draft)
    ? []
    : [...getPingbackTargetPostIds(oldDocument.pingbacks), ...getPingbackTargetPostIds(updatedDocument.pingbacks)];
  await invalidatePostPageCache(
    [updatedDocument._id, ...pingbackTargetPostIds],
    { hardDelete: postVisibilityChanged(oldDocument, updatedDocument) },
  );

  return { updatedDocument, crosspostUpdateWarning: crosspostUpdateResult.crosspostUpdateWarning };
}

export async function updatePost(args: UpdatePostArgs, context: ResolverContext) {
  const { updatedDocument } = await updatePostWithCrosspostWarning(args, context);
  return updatedDocument;
}

function postVisibilityChanged(oldPost: DbPost, newPost: DbPost): boolean {
  return oldPost.draft !== newPost.draft
    || oldPost.deletedDraft !== newPost.deletedDraft
    || oldPost.status !== newPost.status
    || oldPost.rejected !== newPost.rejected
    || oldPost.unlisted !== newPost.unlisted
    || oldPost.hiddenRelatedQuestion !== newPost.hiddenRelatedQuestion
    || oldPost.onlyVisibleToLoggedIn !== newPost.onlyVisibleToLoggedIn
    || oldPost.onlyVisibleToEstablishedAccounts !== newPost.onlyVisibleToEstablishedAccounts
    || oldPost.authorIsUnreviewed !== newPost.authorIsUnreviewed
    || oldPost.isFuture !== newPost.isFuture;
}

export const createPostGqlMutation = makeGqlCreateMutation('Posts', createPost, {
  newCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'Posts', rawResult, context)
});

export const updatePostGqlMutation = async (root: void, args: UpdatePostArgs, context: ResolverContext) => {
  let crosspostUpdateWarning: string | null = null;
  const updatePostRecordingCrosspostWarning = async (updateArgs: UpdatePostArgs, updateContext: ResolverContext) => {
    const result = await updatePostWithCrosspostWarning(updateArgs, updateContext);
    crosspostUpdateWarning = result.crosspostUpdateWarning;
    return result.updatedDocument;
  };
  const { data } = await makeGqlUpdateMutation('Posts', updatePostRecordingCrosspostWarning, {
    editCheck,
    accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'Posts', rawResult, context)
  })(root, args, context);
  return { data, crosspostUpdateWarning };
};




export const graphqlPostTypeDefs = gql`
  input CreatePostDataInput ${
    getCreatableGraphQLFields(schema)
  }

  input CreatePostInput {
    data: CreatePostDataInput!
  }
  
  input UpdatePostDataInput ${
    getUpdatableGraphQLFields(schema)
  }

  input UpdatePostInput {
    selector: SelectorInput!
    data: UpdatePostDataInput!
  }
  
  type PostOutput {
    data: Post
  }

  type UpdatePostOutput {
    data: Post
    crosspostUpdateWarning: String
  }

  extend type Mutation {
    createPost(data: CreatePostDataInput!): PostOutput
    updatePost(selector: SelectorInput!, data: UpdatePostDataInput!): UpdatePostOutput
  }
`;
