import { executePromiseQueue } from "@/lib/utils/asyncUtils";
import { hardDeleteRevisions } from "@/server/collections/revisions/mutations";
import { elasticSyncDocument } from "@/server/search/elastic/elasticCallbacks";
import { backgroundTask } from "@/server/utils/backgroundTask";

const ERASED_TITLE = "[deleted]";
const ERASED_SLUG = "deleted";

const LOGGED_TEXT_FIELDS = [
  "title", "subtitle", "slug", "url", "contents", "customHighlight", "moderationGuidelines", "socialPreview",
];

const SEARCH_SYNC_CONCURRENCY = 10;

async function eraseRevisions(documentIds: string[], context: ResolverContext) {
  const { Revisions, AutomatedContentEvaluations, IframeWidgetSrcdocs, PostPreviews, PostSummaries } = context;
  const revisions = await Revisions.find({ documentId: { $in: documentIds } }, {}, { _id: 1 }).fetch();
  const revisionIds = revisions.map((revision) => revision._id);

  await AutomatedContentEvaluations.rawRemove({ revisionId: { $in: revisionIds } });
  await IframeWidgetSrcdocs.rawRemove({ revisionId: { $in: revisionIds } });
  await PostPreviews.rawRemove({ revisionId: { $in: revisionIds } });
  await PostSummaries.rawRemove({ revisionId: { $in: revisionIds } });
  await hardDeleteRevisions(revisionIds, context);
}

async function syncSearchIndexes(postIds: string[], commentIds: string[], sequenceIds: string[]) {
  await executePromiseQueue([
    ...postIds.map((id) => () => elasticSyncDocument("Posts", id)),
    ...commentIds.map((id) => () => elasticSyncDocument("Comments", id)),
    ...sequenceIds.map((id) => () => elasticSyncDocument("Sequences", id)),
  ], SEARCH_SYNC_CONCURRENCY);
}

/**
 * Irreversibly blanks the titles and text of a user's posts, comments and
 * sequences, and removes the other places that hold copies of that text.
 *
 * This doesn't hide anything; `userDeleteContent` does that. Call this first:
 * deleting a comment PMs its text to its author, unless the text is already gone.
 */
export async function eraseUserContent(userId: string, context: ResolverContext) {
  const { Posts, Comments, Sequences, Chapters, YjsDocuments, SideCommentCaches, FieldChanges } = context;

  const posts = await Posts.find({ userId }, {}, { _id: 1 }).fetch();
  const comments = await Comments.find({ userId }, {}, { _id: 1 }).fetch();
  const sequences = await Sequences.find({ userId }, {}, { _id: 1 }).fetch();
  const postIds = posts.map((post) => post._id);
  const commentIds = comments.map((comment) => comment._id);
  const sequenceIds = sequences.map((sequence) => sequence._id);
  const chapters = await Chapters.find({ sequenceId: { $in: sequenceIds } }, {}, { _id: 1 }).fetch();
  const chapterIds = chapters.map((chapter) => chapter._id);
  const documentIds = [...postIds, ...commentIds, ...sequenceIds, ...chapterIds];

  await Posts.rawUpdateMany({ _id: { $in: postIds } }, { $set: {
    title: ERASED_TITLE,
    slug: ERASED_SLUG,
    url: null,
    contents_latest: null,
    customHighlight: null,
    customHighlight_latest: null,
    moderationGuidelines_latest: null,
    socialPreview: null,
    socialPreviewImageId: null,
    socialPreviewImageAutoUrl: null,
  } });
  await Comments.rawUpdateMany({ _id: { $in: commentIds } }, { $set: {
    title: null,
    contents: null,
    contents_latest: null,
  } });
  await Sequences.rawUpdateMany({ _id: { $in: sequenceIds } }, { $set: {
    title: ERASED_TITLE,
    contents: null,
    contents_latest: null,
  } });
  await Chapters.rawUpdateMany({ _id: { $in: chapterIds } }, { $set: {
    title: null,
    subtitle: null,
    contents: null,
    contents_latest: null,
  } });

  await YjsDocuments.rawRemove({ documentId: { $in: postIds } });
  await SideCommentCaches.rawRemove({ postId: { $in: postIds } });
  await FieldChanges.rawRemove({ documentId: { $in: documentIds }, fieldName: { $in: LOGGED_TEXT_FIELDS } });
  await eraseRevisions(documentIds, context);

  backgroundTask(syncSearchIndexes(postIds, commentIds, sequenceIds));
}
