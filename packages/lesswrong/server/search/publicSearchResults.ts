import chunk from "lodash/chunk";
import once from "lodash/once";
import commentSchema from "@/lib/collections/comments/newSchema";
import postSchema from "@/lib/collections/posts/newSchema";
import revisionSchema from "@/lib/collections/revisions/newSchema";
import userSchema from "@/lib/collections/users/newSchema";
import type { SearchFilterParams } from "@/lib/search/searchFilters";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import type { SearchDocumentMetadata } from "@/server/repos/postAndCommentSearch";

interface Candidate {
  collection: SearchIndexCollectionName
  id: string
  revisionId?: string
  chunk?: number
}

export interface PublicResult {
  key: string
  post?: Partial<Omit<DbPost, "userId">> & { userId: string | null }
  comment?: Partial<Omit<DbComment, "userId">> & { userId: string | null }
  tag?: Partial<DbTag>
  user?: Partial<DbUser>
  sequence?: Partial<DbSequence>
  chunk?: number
}

async function getPublicPostOrComment<N extends "Posts" | "Comments">(
  collection: N, raw: ObjectsByCollectionName[N] | null, context: ResolverContext,
  metadata: SearchDocumentMetadata | undefined, revisionId?: string,
) {
  if (!raw || !metadata) return null;
  if (revisionId !== undefined && (revisionId !== metadata.revisionId || revisionId !== raw.contents_latest)) return null;
  const doc = await accessFilterSingle(null, collection, raw, context);
  if (!doc) return null;
  const {userId, coauthorUserIds} = metadata;
  return {...doc, userId, author: userId ? doc.author : null, coauthorUserIds};
}

async function publicResult(
  context: ResolverContext, filters: SearchFilterParams,
  metadataByDocumentRef: Map<string, SearchDocumentMetadata>,
  matchingSequences: Set<string> | null,
  {collection, id, revisionId, chunk}: Candidate,
): Promise<PublicResult | null> {
  const key = `${collection}:${id}`;
  switch (collection) {
    case "Posts": {
      const metadata = metadataByDocumentRef.get(`post:${id}`);
      const post = await getPublicPostOrComment("Posts", await context.loaders.Posts.load(id), context, metadata, revisionId);
      return post && {key, post, chunk};
    }
    case "Comments": {
      const metadata = metadataByDocumentRef.get(`comment:${id}`);
      const comment = await getPublicPostOrComment("Comments", await context.loaders.Comments.load(id), context, metadata, revisionId);
      return comment && {key, comment, chunk};
    }
    case "Tags": {
      const doc = await context.loaders.Tags.load(id);
      if (!doc || doc.adminOnly || doc.isPlaceholderPage) return null;
      const tag = await accessFilterSingle(null, "Tags", doc, context);
      return tag && {key, tag};
    }
    case "Users": {
      const doc = await context.loaders.Users.load(id);
      if (!doc || doc.deleteContent || doc.hideFromPeopleDirectory || (filters.af && !doc.groups?.includes("alignmentForum"))) return null;
      const user = await accessFilterSingle(null, "Users", doc, context);
      return user && {key, user};
    }
    case "Sequences": {
      if (matchingSequences && !matchingSequences.has(id)) return null;
      const doc = await context.loaders.Sequences.load(id);
      if (!doc || doc.hidden || (filters.af && !doc.af)) return null;
      const sequence = await accessFilterSingle(null, "Sequences", doc, context);
      return sequence && {key, sequence};
    }
  }
}

async function loadBatch(resolve: (hit: Candidate) => Promise<PublicResult | null>, batch: Candidate[]) {
  return filterNonnull(await Promise.all(batch.map(resolve)));
}

export async function publicResultBatches(candidates: Candidate[], filters: SearchFilterParams, context: ResolverContext) {
  const ids = {
    postIds: candidates.filter(hit => hit.collection === "Posts").map(hit => hit.id),
    commentIds: candidates.filter(hit => hit.collection === "Comments").map(hit => hit.id),
  };
  const sequenceIds = candidates.filter(hit => hit.collection === "Sequences").map(hit => hit.id);
  const [metadataByDocumentRef, matchingSequences] = await Promise.all([
    context.repos.contentEmbeddings.getSearchDocumentMetadata(ids, filters),
    sequenceIds.length && filters.authorIds?.length
      ? context.repos.sequences.getSearchIdsByAuthor(sequenceIds, filters.authorIds)
      : null,
  ]);
  const resolve = publicResult.bind(null, context, filters, metadataByDocumentRef, matchingSequences);
  const batches = [];
  for (const batch of chunk(candidates, 50)) {
    batches.push(once(loadBatch.bind(null, resolve, batch)));
  }
  return batches;
}

async function postContents(post: Partial<Pick<DbPost, "_id" | "contents_latest">>, _: unknown, context: ResolverContext) {
  if (!post.contents_latest) return null;
  const rev = await context.loaders.Revisions.load(post.contents_latest);
  if (!rev || rev.draft || rev.collectionName !== "Posts" || rev.documentId !== post._id || rev.fieldName !== "contents") return null;
  return accessFilterSingle(null, "Revisions", rev, context);
}

export async function publicHtml({post, comment, tag, sequence}: PublicResult, context: ResolverContext) {
  if (post) return (await postContents(post, {}, context))?.html;
  return comment?.contents?.html ?? tag?.description?.html ?? sequence?.contents?.html;
}

export const searchFieldResolvers = {
  PostSearchResult: {
    user: postSchema.user.graphql.resolver,
    coauthors: postSchema.coauthors.graphql.resolver,
    contents: postContents,
    pageUrl: postSchema.pageUrl.graphql.resolver,
  },
  CommentSearchResult: {
    user: commentSchema.user.graphql.resolver,
    contents: commentSchema.contents.graphql.resolver,
    pageUrl: commentSchema.pageUrl.graphql.resolver,
  },
  UserSearchResult: {pageUrl: userSchema.pageUrl.graphql.resolver},
  SearchContents: {markdown: revisionSchema.markdown.graphql.resolver},
};
