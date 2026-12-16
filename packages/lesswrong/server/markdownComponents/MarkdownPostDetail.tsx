import type { ViewerComment } from "@/server/reading/viewerComments";
import type { ViewerPostSummary } from "@/server/reading/viewerPosts";
import { postGetPageUrl } from "@/lib/collections/posts/helpers";
import { markdownClasses } from "@/server/markdownApi/markdownResponse";
import type { MarkdownPurpose } from "@/server/markdownApi/apiUtil";
import { MarkdownNode } from "./MarkdownNode";
import { MarkdownByline } from "./MarkdownUserLink";
import { MarkdownDate } from "./MarkdownDate";
import { MarkdownCommentsList } from "./MarkdownCommentsList";

interface MarkdownSequenceSummary {
  _id: string
  title?: string | null
}

interface MarkdownSequenceNeighborPost {
  _id: string
  sequence?: {_id: string} | null
  title: string
}

interface MarkdownPostDetailData extends Omit<ViewerPostSummary, "contents"> {
  isEvent: boolean
  location: string | null
  startTime: string | Date | null
  endTime: string | Date | null
  commentCount: number
}

export function MarkdownPostDetail({
  post,
  topComments = [],
  compactMode = false,
  bodyMarkdown,
  sequence,
  prevPost,
  nextPost,
  htmlPathOverride,
  markdownPathOverride,
  commentsMarkdownPathOverride,
  purpose = "agent",
}: {
  post: MarkdownPostDetailData
  topComments?: ViewerComment[]
  compactMode?: boolean
  bodyMarkdown: string
  sequence?: MarkdownSequenceSummary | null
  prevPost?: MarkdownSequenceNeighborPost | null
  nextPost?: MarkdownSequenceNeighborPost | null
  htmlPathOverride?: string
  markdownPathOverride?: string
  commentsMarkdownPathOverride?: string
  purpose?: MarkdownPurpose
}) {
  const isCurated = !!post.curatedDate;
  const frontpageLabel = post.frontpageDate ? "Frontpage" : "Personal Blog";
  const isLinkpost = post.postCategory === "linkpost";
  const isEvent = !!post.isEvent;
  const htmlPath = htmlPathOverride ?? postGetPageUrl(post);
  const markdownPath = markdownPathOverride ?? `/api/post/${post._id}`;
  const commentsMarkdownPath = commentsMarkdownPathOverride ?? `/api/post/${post._id}/comments`;
  const compactPath = markdownPath.includes("?") ? `${markdownPath}&compact=1` : `${markdownPath}?compact=1`;

  const prevHtmlPath = sequence && prevPost ? `/s/${prevPost.sequence?._id ?? sequence._id}/p/${prevPost._id}` : null;
  const prevMarkdownPath = sequence && prevPost ? `/api/sequence/${prevPost.sequence?._id ?? sequence._id}/post/${prevPost._id}` : null;
  const nextHtmlPath = sequence && nextPost ? `/s/${nextPost.sequence?._id ?? sequence._id}/p/${nextPost._id}` : null;
  const nextMarkdownPath = sequence && nextPost ? `/api/sequence/${nextPost.sequence?._id ?? sequence._id}/post/${nextPost._id}` : null;

  return (
    <div>
      <div className={markdownClasses.title}>
        {post.draft ? "[Draft] " : ""}
        {post.title}
      </div>
      <ul>
        <li><MarkdownByline authors={post.authors} /></li>
        <li><MarkdownDate date={post.postedAt} /></li>
        {post.karma !== null && <li>{post.karma} points</li>}
        {isEvent && post.location ? <li>Location: {post.location}</li> : null}
        {isEvent && post.startTime ? <li>Starts: <MarkdownDate date={post.startTime} /></li> : null}
        {isEvent && post.endTime ? <li>Ends: <MarkdownDate date={post.endTime} /></li> : null}
        {isLinkpost && post.url && (
          <li>
            Linkpost: <a href={post.url}>{post.url}</a>
          </li>
        )}
        {isCurated && <li>Curated</li>}
        {post.tags && post.tags.length > 0
          ? post.tags.map((tag) => (
            <li key={tag._id}>
              Tag: <a href={`/w/${tag.slug}`}>{tag.name}</a>
            </li>
          ))
          : null}
        <li>{frontpageLabel}</li>
        <li>Comments: {post.commentCount ?? 0}</li>
        {purpose === "forCopying" && <li><a href={htmlPath}>Permalink</a></li>}
        {purpose === "agent" && <>
          <li>
            Post URL (HTML):{" "}
            <a href={htmlPath}>{htmlPath}</a>
          </li>
          <li>
            Post URL (Markdown):{" "}
            <a href={markdownPath}>{markdownPath}</a>
          </li>
          <li>
            Comments URL (Markdown):{" "}
            <a href={commentsMarkdownPath}>{commentsMarkdownPath}</a>
          </li>
          <li>
            Post URL (Markdown, compact):{" "}
            <a href={compactPath}>{compactPath}</a>
          </li>
        </>}
        {sequence ? (
          <li>
            Sequence: <a href={`/s/${sequence._id}`}>{sequence.title ?? sequence._id}</a>
            {purpose === "agent" && <>{" "}(<a href={`/api/sequence/${sequence._id}`}>Markdown</a>)</>}
          </li>
        ) : null}
        {prevPost && prevHtmlPath && prevMarkdownPath ? (
          <li>
            Previous in sequence: <a href={prevHtmlPath}>{prevPost.title}</a>
            {purpose === "agent" && <>{" "}(<a href={prevMarkdownPath}>Markdown</a>)</>}
          </li>
        ) : null}
        {nextPost && nextHtmlPath && nextMarkdownPath ? (
          <li>
            Next in sequence: <a href={nextHtmlPath}>{nextPost.title}</a>
            {purpose === "agent" && <>{" "}(<a href={nextMarkdownPath}>Markdown</a>)</>}
          </li>
        ) : null}
        {compactMode ? <li>Mode: compact</li> : null}
      </ul>
      <MarkdownNode markdown={bodyMarkdown} />
      {topComments.length > 0 ? (
        <>
          <h2>Top Comments Index</h2>
          <MarkdownCommentsList
            comments={topComments}
            includeBodies={false}
            purpose={purpose}
            post={post}
          />
        </>
      ) : null}
    </div>
  );
}
