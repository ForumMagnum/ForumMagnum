import React from "react";
import { markdownClasses } from "@/server/markdownApi/markdownResponse";
import type { MarkdownPurpose } from "@/server/markdownApi/apiUtil";
import { MarkdownNode } from "./MarkdownNode";
import { MarkdownUserLink } from "./MarkdownUserLink";
import { MarkdownDate } from "./MarkdownDate";
import { MarkdownCommentsList } from "./MarkdownCommentsList";

interface MarkdownPostTag {
  _id: string
  name: string
  slug: string
}

interface MarkdownPostUser {
  slug: string
  displayName: string
}

interface MarkdownPostContents {
  agentMarkdown?: string | null
}

interface MarkdownSequenceSummary {
  _id: string
  title?: string | null
}

interface MarkdownSequenceNeighborPost {
  _id: string
  slug: string
  title: string
}

export interface MarkdownPostDetailData {
  _id: string
  slug: string
  title: string
  postedAt: string | Date
  baseScore?: number | null
  draft?: boolean | null
  curatedDate?: string | Date | null
  frontpageDate?: string | Date | null
  postCategory?: string | null
  url?: string | null
  isEvent?: boolean | null
  location?: string | null
  startTime?: string | Date | null
  endTime?: string | Date | null
  user: MarkdownPostUser | null
  coauthors?: MarkdownPostUser[] | null
  tags?: MarkdownPostTag[] | null
  contents?: MarkdownPostContents | null
  commentCount?: number | null
}

export function MarkdownPostDetail({
  post,
  topAnswers = [],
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
  topAnswers?: CommentsMarkdownFragment[]
  topComments?: CommentsMarkdownFragment[]
  compactMode?: boolean
  bodyMarkdown?: string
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
  const htmlPath = htmlPathOverride ?? `/posts/${post._id}/${post.slug}`;
  const markdownPath = markdownPathOverride ?? `/api/post/${post.slug}`;
  const commentsMarkdownPath = commentsMarkdownPathOverride ?? `/api/post/${post.slug}/comments`;
  const compactPath = markdownPath.includes("?") ? `${markdownPath}&compact=1` : `${markdownPath}?compact=1`;

  const prevHtmlPath = sequence && prevPost ? `/s/${sequence._id}/p/${prevPost._id}` : null;
  const prevMarkdownPath = sequence && prevPost ? `/api/sequence/${sequence._id}/post/${prevPost._id}` : null;
  const nextHtmlPath = sequence && nextPost ? `/s/${sequence._id}/p/${nextPost._id}` : null;
  const nextMarkdownPath = sequence && nextPost ? `/api/sequence/${sequence._id}/post/${nextPost._id}` : null;

  return (
    <div>
      <div className={markdownClasses.title}>
        {post.draft ? "[Draft] " : ""}
        {post.title}
      </div>
      <ul>
        <li>
          By <MarkdownUserLink user={post.user} />
          {post.coauthors?.map((coauthor, index) => (
            <React.Fragment key={coauthor.slug ?? index}>
              {", "}
              <MarkdownUserLink user={coauthor} />
            </React.Fragment>
          ))}
        </li>
        <li><MarkdownDate date={post.postedAt} /></li>
        <li>{post.baseScore ?? 0} points</li>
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
      <MarkdownNode markdown={bodyMarkdown ?? post.contents?.agentMarkdown ?? ""} />
      {topAnswers.length > 0 ? (
        <>
          <h2>Top Answers</h2>
          <MarkdownCommentsList
            comments={topAnswers}
            includeBodies={!compactMode}
            purpose={purpose}
            markdownRouteBase={`/api/post/${post.slug}/comments`}
            htmlRouteBase={`/posts/${post._id}/${post.slug}/comment`}
          />
        </>
      ) : null}
      {topComments.length > 0 ? (
        <>
          <h2>Top Comments</h2>
          <MarkdownCommentsList
            comments={topComments}
            includeBodies={!compactMode}
            purpose={purpose}
            markdownRouteBase={`/api/post/${post.slug}/comments`}
            htmlRouteBase={`/posts/${post._id}/${post.slug}/comment`}
          />
        </>
      ) : null}
    </div>
  );
}
