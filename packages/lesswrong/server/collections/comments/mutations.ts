import { filterNonnull } from '@/lib/utils/typeGuardUtils';
import { invalidatePostPageCache } from '@/server/postPageCache/invalidatePostPageCache';
import schema from "@/lib/collections/comments/newSchema";
import { userIsAllowedToComment } from "@/lib/collections/users/helpers";
import { isElasticEnabled } from "@/lib/instanceSettings";
import { captureException } from "@/lib/sentryWrapper";
import { sanitizeRejectionReason } from "@/lib/utils/sanitize";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { userCanDo, userOwns } from "@/lib/vulcan-users/permissions";
import { addReferrerToComment, applyQuickTakeAutoTags, assignPostVersion, commentsAlignmentEdit, commentsAlignmentNew, commentsEditSoftDeleteCallback, commentsNewNotifications, commentsNewOperations, commentsNewUserApprovedStatus, commentsPublishedNotifications, createShortformPost, handleReplyToAnswer, lwCommentsNewUpvoteOwnComment, maybeCreateAutomatedContentEvaluationForComment, moveToAnswers, newCommentsEmptyCheck, commentsRateLimit, newCommentTriggerReview, handleDraftState, setTopLevelCommentId, trackCommentRateLimitHit, updateDescendentCommentCountsOnCreate, updateDescendentCommentCountsOnEdit, updatePostLastCommentPromotedAt, updateUserNotesOnCommentRejection, validateDeleteOperations } from "@/server/callbacks/commentCallbackFunctions";
import { updateCountOfReferencesOnOtherCollectionsAfterCreate, updateCountOfReferencesOnOtherCollectionsAfterUpdate } from "@/server/callbacks/countOfReferenceCallbacks";
import { sendAlignmentSubmissionApprovalNotifications } from "@/server/callbacks/sharedCallbackFunctions";
import { getIdForNewDocument, createInitialRevisionsForEditableFields, reuploadImagesIfEditableFieldsChanged, uploadImagesInEditableFields, notifyUsersOfNewPingbackMentions, createRevisionsForEditableFields, runInitialRevisionCallbacks, notifyUsersOfPingbackMentions } from "@/server/editor/make_editable_callbacks";
import { logFieldChanges } from "@/server/fieldChanges";
import { elasticSyncDocument } from "@/server/search/elastic/elasticCallbacks";
import { backgroundTask } from "@/server/utils/backgroundTask";
import { updateCommentEmbeddings } from "@/server/voyage/client";
import { assertLlmMentionAllowed, assertSubmittedLlmMentionAllowed, startLlmReplyForComment } from "@/server/llmReplies/startLlmReplies";
import { getCreatableGraphQLFields, getUpdatableGraphQLFields } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { makeGqlCreateMutation, makeGqlUpdateMutation } from "@/server/vulcan-lib/apollo-server/helpers";
import { getLegacyCreateCallbackProps, getLegacyUpdateCallbackProps, insertAndReturnCreateAfterProps, runFieldOnCreateCallbacks, runFieldOnUpdateCallbacks, updateAndReturnDocument, assignUserIdToData, dataToModifier, modifierToData } from '@/server/vulcan-lib/mutators';
import gql from "graphql-tag";
import { GraphQLError } from "graphql";
import cloneDeep from "lodash/cloneDeep";

/**
 * When creating a comment which is a reply (ie, has `parentCommentId`), use the parent comment
 * to fill in postId and tagId if missing, and if not missing, ensure they're consistent between
 * the mutation options and the parent comment.
 */
async function applyParentCommentContext(
  data: CreateCommentDataInput,
  context: ResolverContext,
  currentUser: DbUser | null,
) {
  if (!data.parentCommentId) return;

  const parentComment = await context.loaders.Comments.load(data.parentCommentId);
  if (!parentComment) return;

  const conflictingFields = [
    data.postId && parentComment.postId && data.postId !== parentComment.postId ? "postId" : null,
    data.tagId && parentComment.tagId && data.tagId !== parentComment.tagId ? "tagId" : null,
  ].filter((field): field is string => !!field);

  if (conflictingFields.length) {
    captureException(new Error(
      `Comment reply submitted with conflicting parent context: fields=${conflictingFields.join(",")}, ` +
      `parentCommentId=${parentComment._id}, userId=${currentUser?._id ?? "none"}, ` +
      `submittedPostId=${data.postId ?? "null"}, parentPostId=${parentComment.postId ?? "null"}, ` +
      `submittedTagId=${data.tagId ?? "null"}, parentTagId=${parentComment.tagId ?? "null"}`
    ));
  }

  data.postId = parentComment.postId ?? null;
  data.tagId = parentComment.tagId ?? null;
}

async function getActiveParentThreadLock(parentCommentId: string | null | undefined, context: ResolverContext): Promise<Date | null> {
  if (!parentCommentId) return null;
  const parentComment = await context.loaders.Comments.load(parentCommentId);
  const lockedUntil = parentComment?.repliesBlockedUntil ?? null;
  return lockedUntil && lockedUntil > new Date() ? lockedUntil : null;
}

async function assertParentThreadNotLocked(user: DbUser, parentCommentId: string | null | undefined, context: ResolverContext) {
  if (userCanDo(user, 'comments.replyOnBlocked.all')) return;
  if (await getActiveParentThreadLock(parentCommentId, context)) {
    throw new GraphQLError("A moderator has deactivated replies on this comment.", {
      extensions: { code: "FORBIDDEN", noSentryCapture: true },
    });
  }
}

async function assertUserCanCommentOnPost(user: DbUser, postId: string | null, isReply: boolean, context: ResolverContext) {
  if (userCanDo(user, 'posts.moderate.all')) return;
  const post = postId ? await context.loaders.Posts.load(postId) : null;
  const author = post ? await context.loaders.Users.load(post.userId) : null;
  const commentingPermission = userIsAllowedToComment(user, post, author, isReply);
  if (!commentingPermission.canComment) {
    throw new GraphQLError(commentingPermission.reason, {
      extensions: { code: "FORBIDDEN", noSentryCapture: true },
    });
  }
}

async function newCheck(user: DbUser | null, document: CreateCommentDataInput | null, context: ResolverContext) {
  if (!user || !document) return false;

  await applyParentCommentContext(document, context, user);
  
  newCommentsEmptyCheck(document);
  await assertParentThreadNotLocked(user, document.parentCommentId, context);
  if (!document.draft) {
    await commentsRateLimit(document.postId ?? null, user, context);
  }

  // Quick takes can be submitted without a postId, in which case createShortformPost
  // puts them on the user's shortform post.
  const shortformPostId = document.shortform ? user.shortformFeedId : null;
  await assertUserCanCommentOnPost(user, document.postId ?? shortformPostId, !!document.parentCommentId, context);

  return userCanDo(user, 'comments.new')
}

async function editCheck(user: DbUser | null, document: DbComment | null, context: ResolverContext, previewDocument: DbComment) {
  if (!user || !document) return false;
  if (document.draft && !previewDocument.draft) {
    await assertParentThreadNotLocked(user, document.parentCommentId, context);
    await assertUserCanCommentOnPost(user, document.postId, !!document.parentCommentId, context);
    await commentsRateLimit(document.postId, user, context);
  }
  return userOwns(user, document)
    ? !document.rejected && userCanDo(user, 'comments.edit.own')
    : userCanDo(user, `comments.edit.all`)
}

export async function createComment({ data }: CreateCommentInput, context: ResolverContext) {
  const { currentUser } = context;
  const documentId = getIdForNewDocument(data);

  await applyParentCommentContext(data, context, currentUser);

  // rejectedReason is rendered raw on the public /moderation page; sanitize on
  // every write so a compromised mod account can't produce stored XSS.
  if (data.rejectedReason != null) {
    data.rejectedReason = sanitizeRejectionReason(data.rejectedReason);
  }

  const callbackProps = await getLegacyCreateCallbackProps('Comments', {
    context,
    data,
    schema,
  });

  assignUserIdToData(data, currentUser, schema);

  data = callbackProps.document;

  data = await runFieldOnCreateCallbacks(schema, data, callbackProps);

  data = await assignPostVersion(data, context);
  data = await createShortformPost(data, callbackProps);
  data = addReferrerToComment(data, callbackProps) ?? data;
  data = await handleReplyToAnswer(data, callbackProps);
  data = await setTopLevelCommentId(data, callbackProps);  

  if (!data.draft) {
    await assertSubmittedLlmMentionAllowed(data.postId ?? null, data.contents?.originalContents, context);
  }

  data = await createInitialRevisionsForEditableFields({
    documentId,
    doc: data,
    props: callbackProps,
  });

  data = await commentsNewOperations(data, currentUser, context);
  data = await commentsNewUserApprovedStatus(data, context);

  const repliesBlockedUntil = await getActiveParentThreadLock(data.parentCommentId, context);
  const dataWithId = { ...data, _id: documentId, repliesBlockedUntil };
  const afterCreateProperties = await insertAndReturnCreateAfterProps(dataWithId, 'Comments', callbackProps);
  let documentWithId = afterCreateProperties.document;

  backgroundTask(updateDescendentCommentCountsOnCreate(documentWithId, afterCreateProperties));

  documentWithId = await runInitialRevisionCallbacks({
    newDoc: documentWithId,
    props: afterCreateProperties,
  });

  documentWithId = await notifyUsersOfPingbackMentions({
    newDoc: documentWithId,
    props: afterCreateProperties,
  });

  await updateCountOfReferencesOnOtherCollectionsAfterCreate('Comments', documentWithId);

  documentWithId = await lwCommentsNewUpvoteOwnComment(documentWithId, currentUser, afterCreateProperties);

  const asyncProperties = {
    ...afterCreateProperties,
    document: documentWithId,
    newDocument: documentWithId,
  };

  await newCommentTriggerReview(asyncProperties);
  if (!documentWithId.draft) {
    await trackCommentRateLimitHit(documentWithId, context);
  }

  if (isElasticEnabled()) {
    backgroundTask(elasticSyncDocument('Comments', documentWithId._id));
  }

  await commentsAlignmentNew(documentWithId, context);
  await commentsNewNotifications(documentWithId, context);

  uploadImagesInEditableFields({
    newDoc: documentWithId,
    props: asyncProperties,
  });

  if (!documentWithId.draft) {
    backgroundTask(updateCommentEmbeddings(documentWithId._id, context.forumType));
    backgroundTask(applyQuickTakeAutoTags(documentWithId, context));
  }
  backgroundTask(maybeCreateAutomatedContentEvaluationForComment(documentWithId, null, context));

  if (documentWithId.postId) {
    await invalidatePostPageCache(documentWithId.postId);
  }

  await startLlmReplyForComment(documentWithId, context).catch(captureException);

  return documentWithId;
}

export async function updateComment({ selector, data }: UpdateCommentInput, context: ResolverContext) {
  const { currentUser, Comments } = context;

  // rejectedReason is rendered raw on the public /moderation page; sanitize on
  // every write so a compromised mod account can't produce stored XSS.
  if (data.rejectedReason != null) {
    data.rejectedReason = sanitizeRejectionReason(data.rejectedReason);
  }

  // Save the original mutation (before callbacks add more changes to it) for
  // logging in FieldChanges
  const origData = cloneDeep(data);

  const {
    documentSelector: commentSelector,
    updateCallbackProperties,
  } = await getLegacyUpdateCallbackProps('Comments', { selector, context, data, schema });

  const { oldDocument } = updateCallbackProperties;

  data = await runFieldOnUpdateCallbacks(schema, data, updateCallbackProperties);

  data = updatePostLastCommentPromotedAt(data, updateCallbackProperties);
  data = handleDraftState(data, updateCallbackProperties);
  data = await validateDeleteOperations(data, updateCallbackProperties);  

  if (oldDocument.draft && data.draft === false) {
    const newContents = data.contents?.originalContents;
    if (newContents) {
      await assertSubmittedLlmMentionAllowed(oldDocument.postId, newContents, context);
    } else {
      await assertLlmMentionAllowed(oldDocument.postId, oldDocument.contents?.html ?? "", context);
    }
  }

  data = await createRevisionsForEditableFields({
    docData: data,
    props: updateCallbackProperties,
  });

  let modifier = dataToModifier(data);
  modifier = await moveToAnswers(modifier, oldDocument, context);

  data = modifierToData(modifier);
  let updatedDocument = await updateAndReturnDocument(data, Comments, commentSelector, context);

  backgroundTask(updateDescendentCommentCountsOnEdit(updatedDocument, updateCallbackProperties));

  updatedDocument = await notifyUsersOfNewPingbackMentions({
    newDoc: updatedDocument,
    props: updateCallbackProperties,
  });

  await updateCountOfReferencesOnOtherCollectionsAfterUpdate('Comments', updatedDocument, oldDocument);

  await updateUserNotesOnCommentRejection(updateCallbackProperties);

  await commentsAlignmentEdit(updatedDocument, oldDocument, context);
  // There really has to be a currentUser here.
  await commentsEditSoftDeleteCallback(updatedDocument, oldDocument, currentUser!, context);
  await commentsPublishedNotifications(updatedDocument, oldDocument, context);
  await sendAlignmentSubmissionApprovalNotifications(updatedDocument, oldDocument, context);

  reuploadImagesIfEditableFieldsChanged({
    newDoc: updatedDocument,
    props: updateCallbackProperties,
  });

  if (isElasticEnabled()) {
    backgroundTask(elasticSyncDocument('Comments', updatedDocument._id));
  }

  if (!updatedDocument.draft) {
    backgroundTask(updateCommentEmbeddings(updatedDocument._id, context.forumType));
  }

  backgroundTask(logFieldChanges({ currentUser, collection: Comments, oldDocument, data: origData }));
  backgroundTask(maybeCreateAutomatedContentEvaluationForComment(updatedDocument, oldDocument, context));

  await invalidatePostPageCache(
    filterNonnull([updatedDocument.postId, oldDocument.postId]),
    { hardDelete: commentVisibilityChanged(oldDocument, updatedDocument) },
  );

  if (oldDocument.draft && !updatedDocument.draft) {
    await trackCommentRateLimitHit(updatedDocument, context);
    await startLlmReplyForComment(updatedDocument, context).catch(captureException);
    backgroundTask(applyQuickTakeAutoTags(updatedDocument, context));
  }

  return updatedDocument;
}

function commentVisibilityChanged(oldComment: DbComment, newComment: DbComment): boolean {
  return oldComment.deleted !== newComment.deleted
    || oldComment.deletedPublic !== newComment.deletedPublic
    || oldComment.rejected !== newComment.rejected
    || oldComment.authorIsUnreviewed !== newComment.authorIsUnreviewed
    || oldComment.draft !== newComment.draft;
}

export const createCommentGqlMutation = makeGqlCreateMutation('Comments', createComment, {
  newCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'Comments', rawResult, context)
});

export const updateCommentGqlMutation = makeGqlUpdateMutation('Comments', updateComment, {
  editCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'Comments', rawResult, context)
});




export const graphqlCommentTypeDefs = gql`
  input CreateCommentDataInput ${
    getCreatableGraphQLFields(schema)
  }

  input CreateCommentInput {
    data: CreateCommentDataInput!
  }
  
  input UpdateCommentDataInput ${
    getUpdatableGraphQLFields(schema)
  }

  input UpdateCommentInput {
    selector: SelectorInput!
    data: UpdateCommentDataInput!
  }
  
  type CommentOutput {
    data: Comment
  }

  extend type Mutation {
    createComment(data: CreateCommentDataInput!): CommentOutput
    updateComment(selector: SelectorInput!, data: UpdateCommentDataInput!): CommentOutput
  }
`;
