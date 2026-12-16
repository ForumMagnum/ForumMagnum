import { postGetCommentCount } from "@/lib/collections/posts/helpers";
import { userGetDisplayName } from "@/lib/collections/users/helpers";
import { gql } from "@/lib/generated/gql-codegen";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { findPostByIdOrSlug } from "@/server/markdownApi/apiUtil";
import { getPublicByline } from "@/server/permissions/publicAuthors";
import { runQuery } from "@/server/vulcan-lib/query";
import { visibleScore } from "./documents";

const postQuery = gql(`
  query PostMarkdownApi($_id: String!, $sequenceId: String, $webLinks: Boolean!) {
    post(selector: {_id: $_id}) {
      result {
        ...MarkdownPostsList
        commentCount
        afCommentCount
        isEvent
        location
        startTime
        endTime
        contents {
          agentMarkdown @skip(if: $webLinks)
          markdown @include(if: $webLinks)
        }
        sequence(sequenceId: $sequenceId) { _id title }
        prevPost(sequenceId: $sequenceId) {
          _id title draft onlyVisibleToEstablishedAccounts
          sequence(sequenceId: $sequenceId, prevOrNext: "prev") { _id }
        }
        nextPost(sequenceId: $sequenceId) {
          _id title draft onlyVisibleToEstablishedAccounts
          sequence(sequenceId: $sequenceId, prevOrNext: "next") { _id }
        }
      }
    }
  }
`);

const listQuery = gql(`
  query MarkdownLatestPosts($selector: PostSelector, $limit: Int, $excerpt: Boolean!) {
    posts(selector: $selector, limit: $limit) {
      results {
        ...MarkdownPostsList
        contents @include(if: $excerpt) { agentMarkdownExcerpt }
      }
    }
  }
`);

export function viewerAuthor(user: DbUser | null, db: ResolverContext) {
  if (!user) return null;
  return {slug: user.slug, displayName: userGetDisplayName(user, db.forumType)};
}

function visibleToViewer(post: Pick<DbPost, "onlyVisibleToEstablishedAccounts">, db: ResolverContext) {
  return !post.onlyVisibleToEstablishedAccounts || !!db.currentUser;
}

export function publishedViewerPost(post: Pick<MarkdownPostsList, "draft" | "onlyVisibleToEstablishedAccounts">, db: ResolverContext) {
  return !post.draft && visibleToViewer(post, db);
}

async function accessiblePost(post: DbPost | null, db: ResolverContext) {
  if (!post || !visibleToViewer(post, db) || !await accessFilterSingle(db.currentUser, "Posts", post, db)) return null;
  return post;
}

export async function viewerPostHeader(ref: {id: string} | {idOrSlug: string}, db: ResolverContext) {
  const raw = "id" in ref ? await db.loaders.Posts.load(ref.id) : await findPostByIdOrSlug(ref.idOrSlug, db);
  const post = await accessiblePost(raw, db);
  if (!post) return null;
  return {
    _id: post._id, slug: post.slug, title: post.title, draft: post.draft, unlisted: post.unlisted,
    commentCount: postGetCommentCount(post, db.forumType),
  };
}

export async function viewerByline(post: Pick<MarkdownPostsList, "userId" | "coauthorUserIds" | "hideAuthor">, db: ResolverContext) {
  const authors = await getPublicByline(post, db);
  return authors.map(author => viewerAuthor(author, db));
}

type SummaryFields = Pick<MarkdownPostsList,
  "_id" | "title" | "slug" | "postedAt" | "draft" | "frontpageDate" | "curatedDate" | "postCategory" | "url" | "tags"
>;

type PostWithExcerpt = MarkdownPostsList & Pick<ViewerPostSummary, "contents">;

async function postSummary(post: MarkdownPostsList, db: ResolverContext) {
  const {_id, title, slug, postedAt, draft, frontpageDate, curatedDate, postCategory, url, tags} = post;
  const authors = await viewerByline(post, db);
  return {
    _id, title, slug, postedAt, draft, frontpageDate, curatedDate, postCategory, url, tags,
    authors, karma: visibleScore(post, db.forumType),
  };
}

export async function viewerPost(idOrSlug: string, sequenceId: string | undefined, webLinks: boolean, db: ResolverContext) {
  const raw = await accessiblePost(await findPostByIdOrSlug(idOrSlug, db), db);
  if (!raw) return null;
  const {data} = await runQuery(postQuery, {_id: raw._id, sequenceId, webLinks}, db);
  const post = data?.post?.result;
  if (!post) return null;
  return {
    ...await postSummary(post, db),
    isEvent: post.isEvent,
    location: post.location,
    startTime: post.startTime,
    endTime: post.endTime,
    sequence: post.sequence,
    prevPost: post.prevPost && publishedViewerPost(post.prevPost, db) ? post.prevPost : null,
    nextPost: post.nextPost && publishedViewerPost(post.nextPost, db) ? post.nextPost : null,
    commentCount: postGetCommentCount(post, db.forumType),
    body: (webLinks ? post.contents?.markdown : post.contents?.agentMarkdown) ?? "",
  };
}

export interface ViewerPostSummary extends SummaryFields {
  authors: Array<{slug: string, displayName: string} | null>
  karma: number | null
  contents?: {agentMarkdownExcerpt: string | null} | null
}

export async function viewerPostSummaries(posts: PostWithExcerpt[], db: ResolverContext): Promise<ViewerPostSummary[]> {
  const published = posts.filter(post => publishedViewerPost(post, db));
  return Promise.all(published.map(async post => ({...await postSummary(post, db), contents: post.contents})));
}

export async function viewerPosts(selector: PostSelector, limit: number, db: ResolverContext, excerpt = false) {
  const {data} = await runQuery(listQuery, {selector, limit, excerpt}, db);
  return viewerPostSummaries(data?.posts?.results ?? [], db);
}
