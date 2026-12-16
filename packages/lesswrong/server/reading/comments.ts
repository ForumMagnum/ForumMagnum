import orderBy from "lodash/orderBy";
import { z } from "zod";
import type { CommentsItem } from "@/lib/researchApi";
import { unflattenComments, type CommentTreeNode } from "@/lib/utils/unflatten";
import { fingerprint, makeCursor, readCursor } from "./cursor";
import {
  commentFields, commentIsReadable, projectDocument, readComment, visibleCommentScore,
  type CommentMetadata, type PublicDocument, type ReadingContext,
} from "./documents";
import { readBody } from "./fetch";
import { resolveDocument } from "./references";

const discussionLimit = 10000;
type Node = CommentTreeNode<CommentMetadata>;

async function discussion(root: PublicDocument, context: ReadingContext) {
  const [kind, id] = root.ref.split(":");
  const comment = kind === "comment" ? await context.comments.load(id) : null;
  const threadId = comment?.topLevelCommentId ?? comment?._id;
  const rows = await context.db.Comments.find({
    postId: comment ? comment.postId : id,
    tagId: comment?.tagId ?? null,
    ...(threadId ? {$or: [{_id: threadId}, {topLevelCommentId: threadId}]} : {}),
  }, {limit: discussionLimit + 1}, commentFields).fetch();
  if (rows.length > discussionLimit) return null;
  return rows.filter(row => commentIsReadable(row, context.db));
}

function ordered(rows: CommentMetadata[], order: CommentsItem["order"], db: ResolverContext) {
  if (order === "top") {
    return orderBy(rows, [row => visibleCommentScore(row, db) ?? -Infinity, "postedAt", "_id"], ["desc", "desc", "asc"]);
  }
  return orderBy(rows, ["postedAt", "_id"], [order === "new" ? "desc" : "asc", "asc"]);
}

function selectBranch(rows: CommentMetadata[], rootId: string | null, item: CommentsItem) {
  const roots = unflattenComments(rows);
  const byId = new Map<string, Node>();
  const stack = [...roots];
  while (stack.length) {
    const node = stack.pop()!;
    byId.set(node.item._id, node);
    stack.push(...node.children);
  }
  if (byId.size !== rows.length) throw new Error("Cyclic comment tree");
  const root = rootId ? byId.get(rootId) : null;
  if (rootId && !root) return null;
  const selected: Node[] = [];
  const maxDepth = item.depth ?? Infinity;
  if (item.direction === "ancestors") {
    let parentId = root?.item.parentCommentId;
    while (parentId && selected.length < maxDepth) {
      const node = byId.get(parentId);
      if (!node) break;
      selected.push(node);
      parentId = node.item.parentCommentId;
    }
    return selected;
  }

  const start = root ? root.children : roots.filter(node => !item.depth || !node.item.parentCommentId);
  const pending = start.map(node => ({node, depth: 1})).reverse();
  while (pending.length) {
    const {node, depth} = pending.pop()!;
    selected.push(node);
    if (depth < maxDepth) {
      for (let i = node.children.length - 1; i >= 0; i--) {
        pending.push({node: node.children[i], depth: depth + 1});
      }
    }
  }
  if (!item.order || item.order === "depth_first") return selected;
  const included = new Set(selected);
  return rows.map(row => byId.get(row._id)!).filter(node => included.has(node));
}

async function presentComment(node: Node, item: CommentsItem, context: ReadingContext) {
  context.comments.prime(node.item._id, node.item);
  const doc = await readComment(node.item._id, context);
  if (!doc) return null;
  const {fields} = item;
  const metadata = await projectDocument(doc, fields, context);
  const replyCount = !fields || fields.includes("replyCount") ? node.children.length : undefined;
  if (!fields?.includes("body") && !fields?.includes("excerpt")) return {...metadata, replyCount};
  const text = await readBody(doc, context);
  if (text.status !== "ok") return {
    ...metadata, replyCount,
    body: fields.includes("body") ? null : undefined,
    excerpt: fields.includes("excerpt") ? null : undefined,
  };
  return {
    ...metadata, replyCount,
    excerpt: fields.includes("excerpt") ? Array.from(text.body).slice(0, 500).join("") : undefined,
    body: fields.includes("body") ? text.body : undefined,
    nextCursor: fields.includes("body") ? text.nextCursor : undefined,
  };
}

export async function getComments(item: CommentsItem, context: ReadingContext) {
  const root = await resolveDocument(item.ref, context);
  if (!root) return {status: "unavailable"};
  const rootId = root.ref.startsWith("comment:") ? root.ref.slice("comment:".length) : null;
  if (!rootId && item.direction === "ancestors") return {status: "invalid", message: "Ancestors require a comment"};
  const order = item.order ?? "depth_first";
  const sort = order === "depth_first" ? item.siblingOrder ?? "top" : order;
  const key = fingerprint(["comments", context.db.forumType, root.ref, item.direction, item.depth, order, sort]);
  const offset = item.cursor ? readCursor(item.cursor, key, z.int().positive().max(discussionLimit)) : 0;
  if (offset === null) return {status: "invalid_cursor"};
  const rows = await discussion(root, context);
  if (!rows) return {status: "too_large", message: "Request a smaller discussion by comment reference"};
  const selected = selectBranch(ordered(rows, sort, context.db), rootId, item);
  if (!selected) return {status: "unavailable"};
  const end = offset + item.limit;
  const page = await Promise.all(selected.slice(offset, end).map(node => presentComment(node, item, context)));
  return {
    status: "ok", ref: root.ref, comments: page.filter(row => row !== null),
    nextCursor: end < selected.length ? makeCursor(key, end) : undefined,
  };
}
