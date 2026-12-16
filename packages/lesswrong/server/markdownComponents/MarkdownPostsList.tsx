import type { ViewerPostSummary } from "@/server/reading/viewerPosts";
import { MarkdownPostListItem } from "./MarkdownPostListItem";

export function MarkdownPostsList({
  posts,
  includeExcerpt = true,
  sequenceId,
}: {
  posts: ViewerPostSummary[]
  includeExcerpt?: boolean
  sequenceId?: string
}) {
  return (
    <div>
      {posts.map((post) => (
        <MarkdownPostListItem key={post._id} post={post} sequenceId={sequenceId} includeExcerpt={includeExcerpt} />
      ))}
    </div>
  );
}
