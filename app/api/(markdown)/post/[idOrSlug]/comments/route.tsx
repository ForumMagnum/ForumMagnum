import { getMarkdownPurpose } from "@/server/markdownApi/apiUtil";
import { viewerPostHeader } from "@/server/reading/viewerPosts";
import { viewerPostComments } from "@/server/reading/viewerComments";
import { renderCommentMarkdown } from "../../commentMarkdownUtils";
import { markdownClasses, markdownResponse } from "@/server/markdownApi/markdownResponse";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { NextRequest } from "next/server";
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

export async function GET(req: NextRequest, { params }: { params: Promise<{ idOrSlug: string }> }) {
  const { idOrSlug } = await params;
  if (!idOrSlug) return new Response("No ID or slug provided", { status: 400 });
  if (req.nextUrl.searchParams.has("commentId")) return renderCommentMarkdown(req, idOrSlug);
  const purpose = getMarkdownPurpose(req);
  const resolverContext = await getContextFromReqAndRes({ req });
  const post = await viewerPostHeader({idOrSlug}, resolverContext);
  if (!post) {
    return new Response("No post found with ID or slug: " + idOrSlug, { status: 404 });
  }

  const limit = parseLimit(req.nextUrl.searchParams.get("limit"));
  const sort = parseSort(req.nextUrl.searchParams.get("sort"));
  const includeReactionUsers = parseIncludeReactionUsers(req.nextUrl.searchParams.get("includeReactionUsers"));
  const comments = await viewerPostComments(post._id, {sort, limit, purpose}, resolverContext);
  const commentCount = post.commentCount ?? comments.length;
  const isTruncated = commentCount > comments.length;

  return await markdownResponse(
    <div>
      <div className={markdownClasses.title}>{post.draft && "[Draft] "}Comments: {post.title}</div>
      {purpose === "agent" && <>
        <div>
          Post URL (Markdown): <a href={`/api/post/${post._id}`}>{`/api/post/${post._id}`}</a>
        </div>
        <div>
          Post URL (HTML): <a href={`/posts/${post._id}/${post.slug}`}>{`/posts/${post._id}/${post.slug}`}</a>
        </div>
        <div>
          Showing {comments.length} of {commentCount} comments (sort={sort}).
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
      </>}
      <MarkdownCommentsList
        comments={comments}
        includeReactionUsers={includeReactionUsers}
        post={post}
        purpose={purpose}
      />
    </div>,
    resolverContext.forumType,
    {purpose},
  );
}
