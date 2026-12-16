import type { ViewerPostSummary } from "@/server/reading/viewerPosts";
import { MarkdownDate } from "./MarkdownDate";
import { MarkdownByline } from "./MarkdownUserLink";
import { MarkdownNode } from "./MarkdownNode";
import { MarkdownPostTagsList } from "./MarkdownPostTagsList";

const sanitizeExcerptForAgents = (excerpt: string): string => {
  return excerpt
    // remove raw HTML table blocks, which are usually token-heavy and low-value in previews
    .replaceAll(/<table[\s\S]*?<\/table>/g, "")
    // remove markdown image embeds in preview snippets
    .replaceAll(/!\[[^\]]*]\([^)]+\)/g, "")
    // collapse repeated blank lines after stripping
    .replaceAll(/\n{3,}/g, "\n\n")
    .trim();
};

export function MarkdownPostListItem({
  post,
  includeExcerpt = true,
  sequenceId,
}: {
  post: ViewerPostSummary
  includeExcerpt?: boolean
  sequenceId?: string
}) {
  const markdownPath = sequenceId ? `/api/sequence/${sequenceId}/post/${post._id}` : `/api/post/${post._id}`;
  const isCurated = !!post.curatedDate;
  const isLinkpost = post.postCategory === "linkpost";
  const rawExcerpt = post.contents?.agentMarkdownExcerpt ?? null;
  const excerpt = rawExcerpt ? sanitizeExcerptForAgents(rawExcerpt) : null;

  return (
    <div>
      <h3>
        <a href={markdownPath}>{post.title}</a>
      </h3>
      <div>
        <MarkdownByline authors={post.authors} />
        <br />
        <MarkdownDate date={post.postedAt} />
      </div>
      <ul>
        {post.karma !== null && <li>Karma: {post.karma}</li>}
        {isCurated ? <li>Curated</li> : null}
        {isLinkpost ? (
          <li>
            Linkpost: {post.url ? <a href={post.url}>{post.url}</a> : "Missing URL"}
          </li>
        ) : null}
        <li>
          <MarkdownPostTagsList post={post} />
        </li>
      </ul>
      {includeExcerpt && excerpt && <MarkdownNode markdown={excerpt} indentLevel={1} />}
      <div>Read more: <a href={markdownPath}>{markdownPath}</a></div>
    </div>
  );
}
