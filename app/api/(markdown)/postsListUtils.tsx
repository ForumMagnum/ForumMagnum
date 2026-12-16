import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { markdownClasses, markdownResponse } from "@/server/markdownApi/markdownResponse";
import { MarkdownPostsList } from "@/server/markdownComponents/MarkdownPostsList";
import { viewerPosts } from "@/server/reading/viewerPosts";
import { NextRequest } from "next/server";

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

const parseLimit = (limitParam: string | null): number => {
  if (!limitParam) return DEFAULT_LIMIT;
  const parsed = Number.parseInt(limitParam, 10);
  if (!Number.isFinite(parsed)) return DEFAULT_LIMIT;
  if (parsed <= 0) return DEFAULT_LIMIT;
  return Math.min(parsed, MAX_LIMIT);
};

export const getPostsListLimit = (req: NextRequest): number =>
  parseLimit(req.nextUrl.searchParams.get("limit"));

export async function renderPostsListResponse(req: NextRequest, options: {
  title: string
  selector: PostSelector
}) {
  const resolverContext = await getContextFromReqAndRes({ req });
  const limit = getPostsListLimit(req);
  const posts = await viewerPosts(options.selector, limit, resolverContext, true);

  return await markdownResponse(
    <div>
      <div className={markdownClasses.title}>{options.title}</div>
      <MarkdownPostsList posts={posts} />
    </div>,
    resolverContext.forumType
  );
}
