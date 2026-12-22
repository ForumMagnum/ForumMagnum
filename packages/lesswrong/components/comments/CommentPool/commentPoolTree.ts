import keyBy from "lodash/keyBy";
import sortBy from "lodash/sortBy";
import uniq from "lodash/uniq";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { unflattenComments, type CommentTreeNode } from "@/lib/utils/unflatten";

export interface CommentPoolEntry {
  comment: CommentsList
  /** The comments in the pool that this one is nested under, outermost first */
  ancestorIds: string[]
}

/** The IDs of comments that have a reply in the list, but aren't in the list themselves */
export function getMissingParentIds(comments: CommentsList[]): string[] {
  const loadedIds = new Set(comments.map(comment => comment._id));
  const parentIds = filterNonnull(comments.map(comment => comment.parentCommentId));
  return uniq(parentIds.filter(parentId => !loadedIds.has(parentId)));
}

/**
 * Add comments that the pool loaded for itself to the ones it was given, which
 * stay in the order they were given in. A comment that was added because
 * there's a reply to it further down goes where the first of its replies was,
 * so that a thread is in the place that the sorting put it. Other added
 * comments go last.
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

export function buildCommentPoolTree({ comments, loadedComments, threadRootId, isAwaitingAncestors }: {
  comments: CommentsList[],
  /** Comments that the pool loaded for itself, which can include ones that are also in `comments` */
  loadedComments: CommentsList[],
  threadRootId: string|undefined,
  /**
   * Whether more comments are on the way that the existing ones are replies to.
   * Until they arrive, the replies are left out, rather than being put at the
   * top level and then moved.
   */
  isAwaitingAncestors: boolean,
}): Array<CommentTreeNode<CommentsList>> {
  const givenIds = new Set(comments.map(comment => comment._id));
  const addedComments = loadedComments.filter(comment => !givenIds.has(comment._id));
  const allComments = addedComments.length > 0 ? mergeAddedComments(comments, addedComments) : comments;
  const tree = unflattenComments(allComments, threadRootId);
  return isAwaitingAncestors ? tree.filter(({ item }) => !item.parentCommentId) : tree;
}

export function getCommentPoolEntries(tree: Array<CommentTreeNode<CommentsList>>, ancestorIds: string[] = []): CommentPoolEntry[] {
  return tree.flatMap(({ item, children }) => [
    { comment: item, ancestorIds },
    ...getCommentPoolEntries(children, [...ancestorIds, item._id]),
  ]);
}
