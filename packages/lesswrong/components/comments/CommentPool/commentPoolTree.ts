import keyBy from "lodash/keyBy";
import sortBy from "lodash/sortBy";
import uniqBy from "lodash/uniqBy";
import { sortModeratorRepliesFirst } from "@/lib/collections/comments/helpers";
import { unflattenComments, type CommentTreeNode } from "@/lib/utils/unflatten";

export interface CommentPoolEntry {
  comment: CommentsList
  /** The comments in the pool that this one is nested under, outermost first */
  ancestorIds: string[]
}

/** For each comment that's missing from the list but has a reply in it, the ID of one of those replies */
export function getRepliesToMissingComments(comments: CommentsList[]): string[] {
  const loadedIds = new Set(comments.map(comment => comment._id));
  const orphans = comments.filter(({ parentCommentId }) => parentCommentId && !loadedIds.has(parentCommentId));
  return uniqBy(orphans, comment => comment.parentCommentId).map(comment => comment._id);
}

/**
 * The given comments stay in order. An added comment that's above one of them
 * in its thread goes where that one was, so that threads are where the sorting
 * put them, and other added comments go last.
 */
function mergeAddedComments(comments: CommentsList[], addedComments: CommentsList[]): CommentsList[] {
  const allComments = [...comments, ...addedComments];
  const commentsById = keyBy(allComments, comment => comment._id);
  const givenPositions = new Map(comments.map((comment, position) => [comment._id, position]));
  const firstDescendantPositions = new Map<string, number>();

  for (const [position, comment] of comments.entries()) {
    let ancestorId = comment.parentCommentId;
    while (ancestorId && !firstDescendantPositions.has(ancestorId)) {
      firstDescendantPositions.set(ancestorId, position);
      ancestorId = commentsById[ancestorId]?.parentCommentId;
    }
  }

  return sortBy(allComments, ({ _id }) => givenPositions.get(_id) ?? firstDescendantPositions.get(_id) ?? Infinity);
}

export function buildCommentPoolTree({ comments, loadedComments, threadRootId, parentCommentId, isAwaitingAncestors }: {
  comments: CommentsList[],
  /** Can include ones that are also in `comments` */
  loadedComments: CommentsList[],
  threadRootId: string|undefined,
  /** The comment outside the pool that its top-level comments are replies to, if there is one */
  parentCommentId: string|undefined,
  /** Until ancestors arrive, the replies to them are left out, rather than being put at the top level and then moved */
  isAwaitingAncestors: boolean,
}): Array<CommentTreeNode<CommentsList>> {
  const givenIds = new Set(comments.map(comment => comment._id));
  const addedComments = loadedComments.filter(comment => !givenIds.has(comment._id));
  const allComments = addedComments.length > 0 ? mergeAddedComments(comments, addedComments) : comments;
  const tree = unflattenComments(sortModeratorRepliesFirst(allComments, parentCommentId), threadRootId);
  return isAwaitingAncestors ? tree.filter(({ item }) => !item.parentCommentId) : tree;
}

export function getCommentPoolEntries(tree: Array<CommentTreeNode<CommentsList>>, ancestorIds: string[] = []): CommentPoolEntry[] {
  return tree.flatMap(({ item, children }) => [
    { comment: item, ancestorIds },
    ...getCommentPoolEntries(children, [...ancestorIds, item._id]),
  ]);
}
