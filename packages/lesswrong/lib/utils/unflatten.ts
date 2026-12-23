import keyBy from 'lodash/keyBy';

export interface ThreadableCommentType {
  _id: string
  parentCommentId?: string | null
  topLevelCommentId?: string | null
}
export interface CommentTreeNode<T extends ThreadableCommentType> {
  item: T,
  children: Array<CommentTreeNode<T>>
}

// Given a set of comments with `parentCommentId`s in them, restructure as a
// tree. Do this in a functional way: rather than edit a children property into
// the existing comments (which requires cloning), like Vulcan-Starter does,
// wrap the comments in an object with `item` and `children` fields. This
// avoids cloning the comment object, which is good because the clone messes
// with React's ability to detect whether updates are needed.
//
// Comments whose parent isn't in the list are at the top level of the tree,
// unless `orphanParentId` is given, in which case they're nested directly
// under the comment with that ID (other than the ones that it's under itself).
export function unflattenComments<T extends ThreadableCommentType>(comments: Array<T>, orphanParentId?: string): Array<CommentTreeNode<T>>
{
  const commentTreeNodes: CommentTreeNode<T>[] = comments.map(comment => ({ item:comment, children:[] }))
  const commentTreeNodesById = keyBy(commentTreeNodes, c=>c.item._id);
  const orphanParentNode = orphanParentId ? commentTreeNodesById[orphanParentId] : undefined;
  const orphanParentRoot = orphanParentNode && getRootNode(orphanParentNode, commentTreeNodesById);
  const roots: CommentTreeNode<T>[] = [];
  
  for (const commentNode of commentTreeNodes) {
    const parentId = commentNode.item.parentCommentId;
    const parentNode = (parentId && commentTreeNodesById[parentId]) || orphanParentNode;
    if (parentNode && commentNode !== orphanParentRoot) {
      parentNode.children.push(commentNode);
    } else {
      roots.push(commentNode);
    }
  }
  return roots;
}

function getRootNode<T extends ThreadableCommentType>(node: CommentTreeNode<T>, nodesById: Record<string, CommentTreeNode<T>>): CommentTreeNode<T> {
  const parentNode = node.item.parentCommentId ? nodesById[node.item.parentCommentId] : undefined;
  return parentNode ? getRootNode(parentNode, nodesById) : node;
}

export function flattenCommentBranch<T extends ThreadableCommentType>(branch: CommentTreeNode<T>): T[] {
  return [branch.item, ...branch.children.flatMap(flattenCommentBranch)];
}
