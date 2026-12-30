"use client";

import React, { useEffect, useState } from "react";
import classNames from "classnames";
import partition from "lodash/partition";
import { gql } from "@/lib/generated/gql-codegen";
import { useQuery } from "@/lib/crud/useQuery";
import SingleColumnSection from "@/components/common/SingleColumnSection";
import Loading from "@/components/vulcan-core/Loading";
import FormatDate from "@/components/common/FormatDate";
import CommentPool from "@/components/comments/CommentPool/CommentPool";
import { standardInitialStates } from "@/components/comments/CommentPool/standardInitialStates";
import LlmTranscript from "@/components/languageModels/LlmTranscript";
import ForumIcon from "@/components/common/ForumIcon";
import LWTooltip from "@/components/common/LWTooltip";
import { Link } from "@/lib/reactRouterWrapper";
import { commentGetPageUrlFromIds } from "@/lib/collections/comments/helpers";
import { postGetPageUrl } from "@/lib/collections/posts/helpers";
import { getLlmVersionFullName } from "@/lib/languageModels/llmRegistry";

const POLL_INTERVAL_MS = 3000;
const COPIED_INDICATOR_MS = 1500;
const FINISHED_RUN_VISIBLE_STEPS = 3;
const TITLE_MAX_CHARACTERS = 200;
const THREAD_HEADING = "\n# Thread\n";
const IMAGES_ANCHOR = "prompt-images";

const LlmRunQuery = gql(`
  query LlmRunPageQuery($runId: String!) {
    llmRun(selector: { _id: $runId }) {
      result {
        ...LlmRunPageFragment
      }
    }
  }
`);

const LlmRunCommentQuery = gql(`
  query LlmRunPageCommentQuery($documentId: String) {
    comment(selector: { _id: $documentId }) {
      result {
        ...CommentsList
        contents {
          triggerText: plaintextMainText
        }
      }
    }
  }
`);

const SECTION_CLASSES = "relative mt-8 [&_.llm-view-run-link]:hidden";
const SECTION_LABEL_CLASSES = "absolute top-0 right-[calc(100%_+_20px)] m-0 text-[16px] font-semibold whitespace-nowrap text-normal max-lg:tw-static max-lg:mb-2.5";

interface PromptPart {
  anchor: string,
  label: string,
  text: string,
}

export default function LlmRunPage({ runId }: { runId: string }) {
  const [isFinished, setIsFinished] = useState(false);
  const [promptExpanded, setPromptExpanded] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);
  const { data, loading } = useQuery(LlmRunQuery, {
    variables: { runId },
    pollInterval: isFinished ? 0 : POLL_INTERVAL_MS,
  });
  const run = data?.llmRun?.result;
  const runIsFinished = run?.status === "completed" || run?.status === "failed";

  const { data: triggerCommentData } = useQuery(LlmRunCommentQuery, {
    variables: { documentId: run?.triggerCommentId },
    skip: !run?.triggerCommentId,
  });
  const { data: replyCommentData, refetch: refetchReplyComment } = useQuery(LlmRunCommentQuery, {
    variables: { documentId: run?.replyCommentId },
    skip: !run?.replyCommentId,
  });
  const triggerComment = triggerCommentData?.comment?.result;
  const replyComment = replyCommentData?.comment?.result;

  const replyCommentId = run?.replyCommentId;
  useEffect(() => {
    if (runIsFinished) {
      setIsFinished(true);
      if (replyCommentId) {
        void refetchReplyComment();
      }
    }
  }, [runIsFinished, replyCommentId, refetchReplyComment]);

  if (!run) {
    return <SingleColumnSection>{loading ? <Loading /> : "This run doesn't exist."}</SingleColumnSection>;
  }

  const isRunning = !runIsFinished;
  const isCompleted = run.status === "completed";
  const modelFullName = getLlmVersionFullName(run.modelName);
  const mention = `@${modelFullName}`;
  const promptParts = getPromptParts(run.systemPrompt, run.contextMessage);
  const [contextImages, stepEntries] = partition(run.transcriptEntries, (entry) => entry.type === "image");
  const copyPrompt = async () => {
    await navigator.clipboard.writeText([run.systemPrompt, run.contextMessage].filter(Boolean).join("\n\n"));
    setPromptCopied(true);
    setTimeout(() => setPromptCopied(false), COPIED_INDICATOR_MS);
  };
  const { post } = run;
  const triggerCommentText = triggerComment?.contents?.triggerText;
  const titleExcerpt = triggerCommentText && getTitleExcerpt(triggerCommentText, mention);
  const title = titleExcerpt ? highlightMention(titleExcerpt, mention, classNames(
    "text-link-color",
    // Layout's global `h1 *` rule would otherwise set it to 500
    "[font-weight:inherit]",
  )) : `${modelFullName}'s reply`;

  return <SingleColumnSection>
    <div className="pt-10 max-sm:pt-5">
      <h1 className="m-0 line-clamp-3 border-l-[3px] border-grey-300 pl-3.5 font-header text-[22px] leading-[1.35] font-semibold text-normal">{title}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[14px] leading-5 text-grey-600 [&_a]:text-grey-600">
        {triggerComment?.user && post && <span>
          <span className="text-normal">{triggerComment.user.displayName}</span> asked <span className="text-normal">{modelFullName}</span> on <Link to={postGetPageUrl(post)}>{post.title}</Link> ·
        </span>}
        {isRunning && <>
          <span>Writing</span>
          <Loading className="m-0 w-auto [&_div]:size-1.5" />
          <span>· started <FormatDate date={run.createdAt} includeAgo /></span>
        </>}
        {run.status === "failed" && <span className="text-error-main">Failed ·</span>}
        {runIsFinished && <FormatDate date={run.createdAt} format="Do MMM YYYY" tooltip={false} />}
      </div>
    </div>

    <section className={SECTION_CLASSES}>
      <h2 className={SECTION_LABEL_CLASSES}>Full Prompt</h2>
      {promptParts.length > 1 && <nav className="absolute top-[30px] right-[calc(100%_+_20px)] flex flex-col gap-1.5 text-right text-[13px] whitespace-nowrap max-lg:tw-static max-lg:mb-2 max-lg:flex-row max-lg:gap-3.5 max-lg:text-left [&_a]:text-grey-600">
        {promptParts.map((part) => <a key={part.anchor} href={`#${part.anchor}`} onClick={() => setPromptExpanded(true)}>
          {part.label}
        </a>)}
        {contextImages.length > 0 && <a href={`#${IMAGES_ANCHOR}`} onClick={() => setPromptExpanded(true)}>Images</a>}
      </nav>}
      <div className="relative rounded-sm bg-panel-darken04 py-3 pr-10 pl-3.5">
        <LWTooltip title="Copy prompt" className="absolute top-2 right-2">
          <button className="flex cursor-pointer border-none bg-transparent p-0.5 text-grey-500 hover:text-grey-700" onClick={copyPrompt} aria-label="Copy prompt">
            <ForumIcon icon={promptCopied ? "Check" : "ClipboardDocument"} className="[--icon-size:16px]" />
          </button>
        </LWTooltip>
        <div className={classNames(
          "font-mono text-[12.5px] leading-[1.5] wrap-anywhere whitespace-pre-wrap text-normal",
          !promptExpanded && "max-h-[6em] overflow-hidden",
        )}>
          {promptParts.map((part) => <div key={part.anchor} id={part.anchor} className="[&+&]:mt-[1.5em]">{part.text}</div>)}
          {contextImages.length > 0 && <div id={IMAGES_ANCHOR} className="[&+&]:mt-[1.5em]">
            {contextImages.map((image) => <div key={image._id} className="[&_a]:text-lw-tertiary-main [&+&]:mt-3">
              {image.url && <a href={image.url} target="_blank" rel="noopener noreferrer">{image.text}</a>}
            </div>)}
          </div>}
        </div>
        {!promptExpanded && <button className="mt-1 cursor-pointer border-none bg-transparent p-0 type-comment text-[12.8px] text-grey-600 hover:opacity-70" onClick={() => setPromptExpanded(true)}>
          (read more)
        </button>}
      </div>
    </section>

    <section className={SECTION_CLASSES}>
      <h2 className={SECTION_LABEL_CLASSES}>Steps</h2>
      <LlmTranscript
        entries={stepEntries}
        finalResponse={run.response}
        isRunning={isRunning}
        initialVisibleSteps={isCompleted ? FINISHED_RUN_VISIBLE_STEPS : undefined}
      />
    </section>

    <section className={SECTION_CLASSES}>
      <h2 className={SECTION_LABEL_CLASSES}>Output</h2>
      {triggerComment && <CommentPool
        comments={[triggerComment, ...(isCompleted && replyComment ? [replyComment] : [])]}
        threadRootId={triggerComment._id}
        treeOptions={{ showPostTitle: false }}
        getInitialStates={standardInitialStates({ forceNotSingleLine: true, forceUnCollapsed: true })}
        expandAll
        ignoreUrl
      />}
      {isRunning && <div className="mt-1 mr-0 mb-0 ml-5 text-[14px]"><Loading className="m-0 w-auto [&_div]:size-1.5" /></div>}
      {run.status === "failed" && <div className="mt-1 mr-0 mb-0 ml-5 text-[14px] text-error-main">
        {modelFullName} couldn't finish this reply.
        {run.error && <span className="mt-0.5 block font-mono text-[12.5px] text-dim60">{run.error}</span>}
      </div>}
      {isCompleted && post && run.replyCommentId && <div className="mr-2.5 text-right text-[14px] [&_a]:text-lw-tertiary-main">
        <Link to={commentGetPageUrlFromIds({ postId: post._id, postSlug: post.slug, commentId: run.replyCommentId })}>See in context</Link>
      </div>}
    </section>
  </SingleColumnSection>;
}

function getPromptParts(systemPrompt: string, contextMessage: string | null): PromptPart[] {
  const parts: PromptPart[] = [{ anchor: "prompt-system", label: "System prompt", text: systemPrompt }];
  if (!contextMessage) {
    return parts;
  }
  const threadStart = contextMessage.lastIndexOf(THREAD_HEADING);
  if (threadStart === -1) {
    return [...parts, { anchor: "prompt-context", label: "Context", text: contextMessage }];
  }
  return [
    ...parts,
    { anchor: "prompt-post", label: "Post", text: contextMessage.slice(0, threadStart).trim() },
    { anchor: "prompt-thread", label: "Thread", text: contextMessage.slice(threadStart).trim() },
  ];
}

function getTitleExcerpt(text: string, mention: string): string {
  const trimmed = text.trim();
  if (trimmed.length <= TITLE_MAX_CHARACTERS) {
    return trimmed;
  }
  const sentences = Array.from(new Intl.Segmenter("en", { granularity: "sentence" }).segment(trimmed), ({ segment }) => segment.trim());
  const mentionIndex = sentences.findIndex((sentence) => sentence.includes(mention));
  if (mentionIndex === -1) {
    return trimmed;
  }
  return mentionIndex === 0 ? sentences[0] : `…${sentences[mentionIndex]}`;
}

function highlightMention(text: string, mention: string, className: string): React.ReactNode {
  return text.split(mention).map((part, index) => <React.Fragment key={index}>
    {index > 0 && <span className={className}>{mention}</span>}
    {part}
  </React.Fragment>);
}
