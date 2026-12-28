import { findPostByIdOrSlug, getPostAccessDeniedResponse } from "@/server/markdownApi/apiUtil";
import { markdownClasses, markdownResponse } from "@/server/markdownApi/markdownResponse";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { runQuery } from "@/server/vulcan-lib/query";
import { NextRequest } from "next/server";
import { gql } from "@/lib/generated/gql-codegen";
import { MarkdownCommentsList } from "@/server/markdownComponents/MarkdownCommentsList";

const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 2000;

const parseLimit = (limitParam: string | null): number => {
  if (!limitParam) return DEFAULT_LIMIT;
  const parsed = Number.parseInt(limitParam, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_LIMIT;
  return Math.min(parsed, MAX_LIMIT);
};

const parseSort = (sortParam: string | null): "top" | "new" | "old" => {
  if (sortParam === "top" || sortParam === "new" || sortParam === "old") {
    return sortParam;
  }
  return "top";
};

const parseIncludeReactionUsers = (value: string | null): boolean => {
  return value === "1" || value === "true";
};

const POST_QUERY = gql(`
  query PostMarkdownCommentsPost($_id: String!) {
    post(selector: {_id: $_id}) {
      result {
        _id
        slug
        title
        commentCount
      }
    }
  }
`);

const TOP_COMMENTS_QUERY = gql(`
  query PostMarkdownCommentsTop($_id: String!, $limit: Int) {
    comments(selector: { postCommentsTop: { postId: $_id } }, limit: $limit) {
      results {
        ...CommentsMarkdownFragment
      }
    }
  }
`);

const NEW_COMMENTS_QUERY = gql(`
  query PostMarkdownCommentsNew($_id: String!, $limit: Int) {
    comments(selector: { postCommentsNew: { postId: $_id } }, limit: $limit) {
      results {
        ...CommentsMarkdownFragment
      }
    }
  }
`);

const OLD_COMMENTS_QUERY = gql(`
  query PostMarkdownCommentsOld($_id: String!, $limit: Int) {
    comments(selector: { postCommentsOld: { postId: $_id } }, limit: $limit) {
      results {
        ...CommentsMarkdownFragment
      }
    }
  }
`);

const ANSWERS_AND_REPLIES_QUERY = gql(`
  query PostMarkdownAnswersAndReplies($_id: String!, $sortBy: String, $limit: Int) {
    comments(selector: { answersAndReplies: { postId: $_id, sortBy: $sortBy } }, limit: $limit) {
      results {
        ...CommentsMarkdownFragment
      }
    }
  }
`);

export async function GET(req: NextRequest, { params }: { params: Promise<{ idOrSlug: string }> }) {
  const { idOrSlug } = await params;
  if (!idOrSlug) return new Response("No ID or slug provided", { status: 400 });
  const resolverContext = await getContextFromReqAndRes({ req });
  const rawPost = await findPostByIdOrSlug(idOrSlug, resolverContext);
  if (!rawPost) {
    return new Response("No post found with ID or slug: " + idOrSlug, { status: 404 });
  }
  const accessDeniedResponse = await getPostAccessDeniedResponse(rawPost, resolverContext);
  if (accessDeniedResponse) return accessDeniedResponse;

  const limit = parseLimit(req.nextUrl.searchParams.get("limit"));
  const sort = parseSort(req.nextUrl.searchParams.get("sort"));
  const includeReactionUsers = parseIncludeReactionUsers(req.nextUrl.searchParams.get("includeReactionUsers"));
  const { data: postData } = await runQuery(POST_QUERY, { _id: rawPost._id }, resolverContext);
  const post = postData?.post?.result;

  if (!post) {
    return new Response("No post found with ID or slug: " + idOrSlug, { status: 404 });
  }

  const queryBySort = sort === "new"
    ? NEW_COMMENTS_QUERY
    : sort === "old"
      ? OLD_COMMENTS_QUERY
      : TOP_COMMENTS_QUERY;
  const [{ data: answersData }, { data: commentsData }] = await Promise.all([
    runQuery(ANSWERS_AND_REPLIES_QUERY, { _id: rawPost._id, sortBy: sort, limit }, resolverContext),
    runQuery(queryBySort, { _id: rawPost._id, limit }, resolverContext),
  ]);
  const answersAndReplies = answersData?.comments?.results ?? [];
  const comments = (commentsData?.comments?.results ?? []).slice(0, limit - answersAndReplies.length);
  const shownCount = answersAndReplies.length + comments.length;
  const commentCount = post.commentCount ?? shownCount;
  const isTruncated = shownCount >= limit && commentCount > shownCount;

  return await markdownResponse(
    <div>
      <div className={markdownClasses.title}>Comments: {post.title}</div>
      <div>
        Post URL (Markdown): <a href={`/api/post/${post.slug}`}>{`/api/post/${post.slug}`}</a>
      </div>
      <div>
        Post URL (HTML): <a href={`/posts/${post._id}/${post.slug}`}>{`/posts/${post._id}/${post.slug}`}</a>
      </div>
      <div>
        Showing {shownCount} of {commentCount} comments (sort={sort}).
      </div>
      {isTruncated ? (
        <div>
          To load more comments, increase <code>?limit=...</code> (max {MAX_LIMIT}).
        </div>
      ) : null}
      <div>
        {includeReactionUsers
          ? "Reaction user names: included."
          : <>For reaction user names, use <code>?includeReactionUsers=1</code>.</>}
      </div>
      {answersAndReplies.length > 0 ? (
        <>
          <h2>Answers and Replies to Them</h2>
          <MarkdownCommentsList
            comments={answersAndReplies}
            includeReactionUsers={includeReactionUsers}
            markdownRouteBase={`/api/post/${post.slug}/comments`}
            htmlRouteBase={`/posts/${post._id}/${post.slug}/comment`}
          />
          {comments.length > 0 ? <h2>Other Comments</h2> : null}
        </>
      ) : null}
      <MarkdownCommentsList
        comments={comments}
        includeReactionUsers={includeReactionUsers}
        markdownRouteBase={`/api/post/${post.slug}/comments`}
        htmlRouteBase={`/posts/${post._id}/${post.slug}/comment`}
      />
    </div>,
    resolverContext.forumType
  );
}
