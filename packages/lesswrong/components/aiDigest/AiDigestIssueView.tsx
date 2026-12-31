"use client";

import React, { useState } from "react";
import classNames from "classnames";
import { postGetPageUrl } from "@/lib/collections/posts/helpers";
import {
  buildAiDigestPreview,
  formatAiDigestPostAuthors as formatPostAuthors,
  truncateAiDigestText,
  type DigestContentLookup,
  itemKey,
  postReadMoreLabel,
  getCommentUrl,
  threadTitle,
  discussionCommentMaxLength,
  aiDigestContentIds,
  aiDigestDiscussionThread,
} from "@/lib/aiDigest/aiDigestDisplay";
import { aiDigestPresentation } from "@/lib/aiDigest/aiDigestPresentation";
import { gql } from "@/lib/generated/gql-codegen";
import type { CommentTreeNode } from "@/lib/utils/unflatten";
import type {
  AiDigestEmailComment,
  AiDigestEmailPost,
} from "@/lib/generated/gql-codegen/graphql";
import { useQuery } from "@/lib/crud/useQuery";
import { defineStyles, useStyles } from "@/components/hooks/useStyles";
import ContentStyles from "@/components/common/ContentStyles";
import { ContentItemBody } from "@/components/contents/ContentItemBody";
import FormatDate from "@/components/common/FormatDate";
import { aiDigestClasses } from "./aiDigestClasses";
import ForumIcon from "@/components/common/ForumIcon";
import SectionTitle from "@/components/common/SectionTitle";
import Loading from "@/components/vulcan-core/Loading";

const AiDigestIssueContentQuery = gql(`
  query AiDigestIssueContent($postIds: [String!], $commentIds: [String!]) {
    posts(
      selector: { default: { exactPostIds: $postIds } }
      limit: 20
      enableTotal: false
    ) {
      results {
        ...AiDigestEmailPost
      }
    }
    comments(
      selector: { default: { commentIds: $commentIds } }
      limit: 40
      enableTotal: false
    ) {
      results {
        ...AiDigestEmailComment
      }
    }
  }
`);

// Drops multimedia and mutes links so a preview reads as running text rather
// than as a second card inside the card.
function previewBodyStyles(theme: ThemeType, { margin, fontSize, lineHeight }: {
  margin: string;
  fontSize: number;
  lineHeight: number;
}) {
  return {
    margin,
    "& p, & blockquote, & li": {
      fontSize: `${fontSize}px !important`,
      lineHeight,
    },
    "& p:first-child, & blockquote:first-child, & ol:first-child, & ul:first-child": {
      marginTop: 0,
    },
    "& p:last-child, & blockquote:last-child, & ol:last-child, & ul:last-child": {
      marginBottom: 0,
    },
    "& a": {
      color: `${theme.palette.text.normal} !important`,
    },
    "& img, & iframe, & video": {
      display: "none",
    },
  };
}

const styles = defineStyles("AiDigestIssueView", (theme: ThemeType) => ({
  excerpt: aiDigestPresentation.headline.excerpt,
  compactExcerpt: aiDigestPresentation.compact.excerpt,
  previewBody: previewBodyStyles(theme, aiDigestPresentation.headline.excerpt),
  compactPreviewBody: previewBodyStyles(theme, aiDigestPresentation.compact.excerpt),
}));

const CARD_CLASSES = classNames(aiDigestClasses.card, "overflow-hidden bg-[light-dark(#fffdf9,#2d2d2b)]");
const TITLE_LINK_CLASSES = "text-normal no-underline hover:text-primary-main";
const EMPHASIZED_METADATA_AUTHOR_CLASSES = classNames(aiDigestClasses.author, "text-normal");
const MISSING_ITEM_CLASSES = "px-0 py-3.5 text-[12px] text-grey-600 italic";

function ItemMetadata({
  author,
  postedAt,
  permalinkUrl,
  permalinkLabel,
  className,
  authorClassName,
}: {
  author: string;
  postedAt: string;
  permalinkUrl: string;
  permalinkLabel: string;
  className: string;
  authorClassName?: string;
}) {
  return (
    <div className={classNames("flex flex-wrap items-center text-grey-600", className)}>
      <span className={authorClassName}>{author}</span>
      <span className="mx-1.5 my-0 text-grey-500" aria-hidden="true">·</span>
      <FormatDate date={postedAt} />
      <a
        href={permalinkUrl}
        className="ml-[7px] inline-flex items-center text-grey-600 no-underline opacity-72 hover:text-primary-main hover:opacity-100 focus-visible:rounded-[2px] focus-visible:text-primary-main focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-main"
        aria-label={permalinkLabel}
        title="Permalink"
      >
        <ForumIcon icon="Link" className="[--icon-size:13px]" />
      </a>
    </div>
  );
}

function ItemFooter({
  url,
  label,
  reason,
}: {
  url: string;
  label: string;
  reason?: string;
}) {
  return (
    <div className={classNames(aiDigestClasses.footer, "flex flex-wrap items-baseline gap-x-4 gap-y-2 border-t border-[light-dark(#efe9dc,#4a4844)]")}>
      <a href={url} className={classNames(aiDigestClasses.readMore, "shrink-0 text-[light-dark(#5f9b65,#8bbf91)] no-underline hover:underline")}>{label}</a>
      {reason && <div className={classNames(aiDigestClasses.reason, "min-w-0 flex-[1_1_220px] text-right leading-[1.4] text-balance text-grey-600 italic max-sm:basis-full max-sm:text-left")}>{reason}</div>}
    </div>
  );
}

function PostItem({ post, item }: { post: AiDigestEmailPost; item: AiDigestItem }) {
  const classes = useStyles(styles);
  const postUrl = postGetPageUrl(post);
  const imageUrl = post.socialPreviewData.imageUrl;

  if (item.placement === "quiet") {
    return (
      <div className={aiDigestClasses.quietItem}>
        <a
          href={postUrl}
          className={classNames(
            aiDigestClasses.quietTitle,
            "font-header no-underline hover:text-primary-main",
            item.isRead ? "text-dim55" : "text-normal",
          )}
        >
          {post.title}
        </a>
        <span className={classNames(aiDigestClasses.quietAuthor, "ml-2 text-grey-600")}>{formatPostAuthors(post)}</span>
      </div>
    );
  }

  if (item.placement === "compact") {
    const preview = item.previewHtml
      ? buildAiDigestPreview(
        item.previewHtml,
        aiDigestPresentation.previewHtmlCharacters.compactPost,
      )
      : null;
    const excerpt = preview
      ? preview.text
      : truncateAiDigestText(
        post.contentsExcerpt?.plaintextDescription ?? "",
        aiDigestPresentation.excerptCharacters.compactPost,
      );
    return (
      <article
        className={classNames(CARD_CLASSES, "grid", imageUrl ? "grid-cols-[minmax(0,1fr)_112px]" : "grid-cols-[1fr]")}
      >
        <div className={classNames(aiDigestClasses.compactBody, "min-w-0")}>
          <h3 className={classNames(aiDigestClasses.compactTitle, "font-header")}>
            <a href={postUrl} className={TITLE_LINK_CLASSES}>{post.title}</a>
          </h3>
          <ItemMetadata
            author={formatPostAuthors(post) || "A LessWrong author"}
            postedAt={post.postedAt}
            permalinkUrl={postUrl}
            permalinkLabel={`Permalink to ${post.title}`}
            className={classNames(aiDigestClasses.compactMetadata, "leading-[1.4]")}
          />
          {preview ? (
            <ContentStyles contentType="post">
              <ContentItemBody
                className={classes.compactPreviewBody}
                dangerouslySetInnerHTML={{ __html: preview.html }}
              />
            </ContentStyles>
          ) : excerpt && (
            <a href={postUrl} className="text-inherit no-underline">
              <p className={classNames(classes.compactExcerpt, "type-post")}>{excerpt}</p>
            </a>
          )}
        </div>
        {imageUrl && (
          <a href={postUrl} className={aiDigestClasses.compactImageWrap} aria-label={`Read ${post.title}`}>
            <img className={classNames(aiDigestClasses.compactImage, "w-full")} src={imageUrl} alt="" />
          </a>
        )}
        <div className={classNames(aiDigestClasses.compactFooter, "col-span-full")}>
          <ItemFooter
            url={postUrl}
            label={postReadMoreLabel(post, excerpt)}
            reason={item.reason}
          />
        </div>
      </article>
    );
  }

  const preview = item.previewHtml
    ? buildAiDigestPreview(
      item.previewHtml,
      aiDigestPresentation.previewHtmlCharacters.headlinePost,
    )
    : null;
  const excerpt = preview
    ? preview.text
    : truncateAiDigestText(
      post.contentsExcerpt?.plaintextDescription ?? "",
      aiDigestPresentation.excerptCharacters.headlinePost,
    );
  return (
    <article className={CARD_CLASSES}>
      {imageUrl && (
        <a href={postUrl} aria-label={`Read ${post.title}`}>
          <img className={aiDigestClasses.headlineImage} src={imageUrl} alt="" />
        </a>
      )}
      <div className={aiDigestClasses.headlineBody}>
        <h2 className={classNames(aiDigestClasses.headlineTitle, "font-header")}>
          <a href={postUrl} className={TITLE_LINK_CLASSES}>{post.title}</a>
        </h2>
        <ItemMetadata
          author={formatPostAuthors(post) || "A LessWrong author"}
          postedAt={post.postedAt}
          permalinkUrl={postUrl}
          permalinkLabel={`Permalink to ${post.title}`}
          className={aiDigestClasses.headlineMetadata}
        />
        {preview ? (
          <ContentStyles contentType="post">
            <ContentItemBody
              className={classes.previewBody}
              dangerouslySetInnerHTML={{ __html: preview.html }}
            />
          </ContentStyles>
        ) : excerpt && (
          <a href={postUrl} className="text-inherit no-underline">
            <p className={classNames(classes.excerpt, "type-post")}>{excerpt}</p>
          </a>
        )}
        <ItemFooter
          url={postUrl}
          label={postReadMoreLabel(post, excerpt)}
          reason={item.reason}
        />
      </div>
    </article>
  );
}

function QuickTakeItem({
  comment,
  item,
}: {
  comment: AiDigestEmailComment;
  item: AiDigestItem;
}) {
  const commentUrl = getCommentUrl(comment);
  const commentPermalinkUrl = getCommentUrl(comment);
  const text = truncateAiDigestText(
    comment.contents?.plaintextMainText ?? "",
    aiDigestPresentation.excerptCharacters.fullQuickTake,
  );
  return (
    <article className={CARD_CLASSES}>
      <div className={aiDigestClasses.quickTakeBody}>
        <div className={classNames(aiDigestClasses.quickTakeMeta, "flex items-center justify-between gap-3")}>
          <ItemMetadata
            author={comment.user?.displayName ?? "A LessWrong reader"}
            postedAt={comment.postedAt}
            permalinkUrl={commentPermalinkUrl}
            permalinkLabel="Permalink to this quick take"
            className={classNames(aiDigestClasses.date, "min-w-0 leading-[1.2]")}
            authorClassName={EMPHASIZED_METADATA_AUTHOR_CLASSES}
          />
          <span className={classNames(aiDigestClasses.quickTakeLabel, "shrink-0 bg-[light-dark(#e5eadc,#303a2f)] text-[light-dark(#647259,#aab7a0)] uppercase")}>Quick take</span>
        </div>
        {text && (
          <a href={commentUrl} className="text-inherit no-underline">
            <p className={aiDigestClasses.quickTakeText}>{text}</p>
          </a>
        )}
        <ItemFooter url={commentUrl} label="Read more" reason={item.reason} />
      </div>
    </article>
  );
}

function CommentBox({
  node,
  anchorCommentId,
  contextCommentIds,
  nestingLevel = 0,
}: {
  node: CommentTreeNode<AiDigestEmailComment>;
  anchorCommentId: string;
  contextCommentIds: string[];
  nestingLevel?: number;
}) {
  const comment = node.item;
  const commentUrl = getCommentUrl(comment);
  const maxLength = discussionCommentMaxLength(
    comment._id,
    anchorCommentId,
    contextCommentIds,
  );
  const text = truncateAiDigestText(
    comment.contents?.plaintextMainText ?? "",
    maxLength,
  );
  return (
    <div
      className={classNames(
        aiDigestClasses.comment,
        "border border-comment-border",
        nestingLevel === 0
          ? classNames(aiDigestClasses.rootComment, "bg-panel-comment-node-root")
          : classNames(
            "mb-1.5 ml-2 rounded-r-none border-r-0 max-[400px]:mb-[5px] max-[400px]:ml-[5px]",
            nestingLevel % 2 === 0 ? "bg-panel-comment-node-odd" : "bg-panel-comment-node-even",
          ),
      )}
    >
      <div className={aiDigestClasses.commentContent}>
        <ItemMetadata
          author={comment.user?.displayName ?? "A LessWrong reader"}
          postedAt={comment.postedAt}
          permalinkUrl={getCommentUrl(comment)}
          permalinkLabel="Permalink to this comment"
          className={classNames(aiDigestClasses.commentByline, aiDigestClasses.date, "leading-[1.3]")}
          authorClassName={EMPHASIZED_METADATA_AUTHOR_CLASSES}
        />
        <a href={commentUrl} className="text-inherit no-underline">
          <div className={aiDigestClasses.commentText}>{text}</div>
        </a>
      </div>
      {node.children.map((reply) => (
        <CommentBox
          key={reply.item._id}
          node={reply}
          anchorCommentId={anchorCommentId}
          contextCommentIds={contextCommentIds}
          nestingLevel={nestingLevel + 1}
        />
      ))}
    </div>
  );
}

function DiscussionItem({
  comment,
  item,
  content,
}: {
  comment: AiDigestEmailComment;
  item: AiDigestItem;
  content: DigestContentLookup;
}) {
  const commentUrl = getCommentUrl(comment);
  const { roots, contextCommentIds } = aiDigestDiscussionThread(item, content);
  const { prefix, subject } = threadTitle(comment);
  return (
    <article className={CARD_CLASSES}>
      <div className={aiDigestClasses.discussionBody}>
        <h3 className={classNames(aiDigestClasses.discussionTitle, "type-post italic")}>
          <a href={commentUrl} className="text-[light-dark(#4d4a43,#b3aea3)] no-underline hover:text-primary-main">
            {prefix ? `${prefix} ` : ""}
            <span className={aiDigestClasses.discussionTitleSubject}>{subject}</span>
          </a>
        </h3>
        {roots.map((root) => (
          <CommentBox
            key={root.item._id}
            node={root}
            anchorCommentId={comment._id}
            contextCommentIds={contextCommentIds}
          />
        ))}
        <ItemFooter url={commentUrl} label="View thread" reason={item.reason} />
      </div>
    </article>
  );
}

function DigestItem({
  item,
  content,
}: {
  item: AiDigestItem;
  content: DigestContentLookup;
}) {
  if (item.documentRef.documentType === "post") {
    const post = content.postsById.get(item.documentRef.documentId);
    return post
      ? <PostItem post={post} item={item} />
      : <div className={MISSING_ITEM_CLASSES}>This post is no longer available.</div>;
  }

  const comment = content.commentsById.get(item.documentRef.documentId);
  if (!comment) {
    return <div className={MISSING_ITEM_CLASSES}>This discussion item is no longer available.</div>;
  }
  if (item.documentRef.documentType === "quickTake") {
    return <QuickTakeItem comment={comment} item={item} />;
  }
  return <DiscussionItem comment={comment} item={item} content={content} />;
}

function DigestSection({
  section,
  content,
}: {
  section: AiDigestSection;
  content: DigestContentLookup;
}) {
  return (
    <section className={aiDigestClasses.section}>
      {section.title && (section.kind === "curated"
        ? <div className={classNames(aiDigestClasses.curatedTitle, "flex items-center text-[light-dark(#8a8577,#a8a397)] after:ml-3 after:h-px after:flex-1 after:bg-[light-dark(#d8d1c0,#535049)]")}>{section.title}</div>
        : <SectionTitle title={section.title} noTopMargin noBottomPadding />)}
      {section.items.map((item, index) => (
        <div
          className={section.kind === "curated"
            ? (index === 0 ? "mt-3.5" : "mt-3")
            : "mt-6"
          }
          key={itemKey(item)}
        >
          <DigestItem item={item} content={content} />
        </div>
      ))}
    </section>
  );
}

const CUSTOM_PROMPT_PREVIEW_LENGTH = 200;

function CustomPromptCard({ personalInstructions }: { personalInstructions: string }) {
  const [expanded, setExpanded] = useState(false);
  const preview = truncateAiDigestText(personalInstructions, CUSTOM_PROMPT_PREVIEW_LENGTH);
  const isTruncated = preview.length < personalInstructions.replace(/\s+/g, " ").trim().length;
  return (
    <div className="mt-3.5 rounded-[6px] bg-panel-darken05 px-5 pt-[15px] pb-4 text-[13px] leading-[1.55] text-grey-800">
      <div className={classNames(aiDigestClasses.customPromptLabel, "text-grey-600")}>Your custom prompt</div>
      <span className="whitespace-pre-wrap italic">
        {expanded ? personalInstructions : preview}
      </span>
      {isTruncated && (
        <>
          {" "}
          <button
            type="button"
            className="cursor-pointer border-none bg-transparent p-0 [font-family:inherit] text-[13px] text-primary-main hover:text-primary-dark"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "see less" : "see more"}
          </button>
        </>
      )}
    </div>
  );
}

export function AiDigestIssueView({
  spec,
  personalInstructions,
}: {
  spec: AiDigestSpec;
  personalInstructions?: string | null;
}) {
  const { postIds, commentIds } = aiDigestContentIds(spec);
  const { data, loading, error } = useQuery(AiDigestIssueContentQuery, {
    variables: { postIds, commentIds },
    ssr: false,
  });

  if (loading) {
    return <Loading />;
  }
  if (error) {
    return <p className="text-error-main">Could not load this content: {error.message}</p>;
  }

  const posts = data?.posts?.results ?? [];
  const comments = data?.comments?.results ?? [];
  const content: DigestContentLookup = {
    postsById: new Map(posts.map((post) => [post._id, post])),
    commentsById: new Map(comments.map((comment) => [comment._id, comment])),
  };

  return (
    <div className="text-normal">
      <aside className={classNames(aiDigestClasses.aiNote, aiDigestClasses.aiNoteBox, "bg-[light-dark(#e5eadc,#303a2f)]")}>
        <div className={classNames(aiDigestClasses.aiNoteLabel, "text-[light-dark(#596650,#aab7a0)]")}>AI Note · {spec.aiNote.modelName}</div>
        {spec.aiNote.paragraphs.map((paragraph, index) => (
          <p className={classNames(aiDigestClasses.aiNoteParagraph, "font-[family-name:'cronos-pro','Trebuchet_MS',Calibri,sans-serif] first-of-type:mt-0")} key={index}>{paragraph}</p>
        ))}
      </aside>
      {personalInstructions && (
        <CustomPromptCard personalInstructions={personalInstructions} />
      )}
      {spec.sections.map((section) => (
        <DigestSection key={section.kind} section={section} content={content} />
      ))}
    </div>
  );
}
