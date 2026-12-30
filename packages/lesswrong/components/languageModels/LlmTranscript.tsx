"use client";

import React, { useState } from "react";
import classNames from "classnames";
import ForumIcon, { type ForumIconName } from "@/components/common/ForumIcon";
import { getMarkdownItNoMathjax } from "@/lib/utils/markdownItPlugins";
import { sanitize } from "@/lib/utils/sanitize";

const MAX_TOOL_RESULT_CHARACTERS = 5000;
const MAX_SITE_MARKERS = 3;
const ROW_CLASSES = "flex min-w-0 list-none items-center gap-2 text-[14px] leading-5 text-dim60 [&::-webkit-details-marker]:hidden";
const ICON_CLASSES = "LlmTranscript-icon shrink-0 text-grey-500 [--icon-size:14px]";
const META_CLASSES = "flex shrink-0 items-center gap-1.5 text-[13px] whitespace-nowrap text-grey-500";
const CHEVRON_CLASSES = "size-0 border-t-4 border-r-0 border-b-4 border-l-[5px] border-t-transparent border-b-transparent border-l-grey-600 transition-transform duration-150 [details[open]>summary_&]:rotate-90";
const BODY_CLASSES = "pt-0.5 pr-0 pb-2 pl-[22px] text-[13.5px] leading-[1.5] [&_ol]:m-0 [&_ol]:pl-[18px]";
const SHIMMER_CLASSES = "animate-[llm-transcript-shimmer_1.8s_linear_infinite] bg-[linear-gradient(90deg,var(--lw-color-grey-600)_0%,var(--lw-color-grey-600)_40%,var(--lw-text-color-normal)_50%,var(--lw-color-grey-600)_60%,var(--lw-color-grey-600)_100%)] bg-size-[200%_100%] bg-clip-text text-transparent";

interface ModelTextStep {
  kind: "modelText",
  origin: "reasoning" | "text",
  text: string,
}

interface ToolStep {
  kind: "tool",
  call: LlmRunTranscriptEntryFragment,
  result: LlmRunTranscriptEntryFragment | null,
  links: LinkResult[],
}

interface SourcesStep {
  kind: "sources",
  sources: LinkResult[],
}

type TranscriptStep = ModelTextStep | ToolStep | SourcesStep;

interface LinkResult {
  url: string,
  title: string,
}

const LlmTranscript = ({ entries, finalResponse, isRunning, initialVisibleSteps }: {
  entries: LlmRunTranscriptEntryFragment[],
  finalResponse: string | null,
  isRunning: boolean,
  initialVisibleSteps?: number,
}) => {
  const [showAll, setShowAll] = useState(false);
  const steps = getTranscriptSteps(entries, finalResponse);
  const isCollapsed = !showAll && initialVisibleSteps !== undefined && steps.length > initialVisibleSteps;
  const visibleSteps = isCollapsed ? steps.slice(0, initialVisibleSteps) : steps;

  return <div>
    {visibleSteps.map((step, index) => <TranscriptStepItem key={index} step={step} isRunning={isRunning} />)}
    {isRunning && steps.length === 0 && <div className={classNames(ROW_CLASSES, "px-0 py-[5px]")}>
      <span className={SHIMMER_CLASSES}>Starting</span>
    </div>}
    {isCollapsed && <button className="mt-1 ml-[22px] cursor-pointer border-none bg-transparent p-0 type-body2 text-lw-tertiary-main hover:opacity-70" onClick={() => setShowAll(true)}>
      Show all {steps.length} steps
    </button>}
  </div>;
};

const TranscriptStepItem = ({ step, isRunning }: { step: TranscriptStep, isRunning: boolean }) => {
  switch (step.kind) {
    case "modelText":
      return <ModelTextStepItem text={step.text} />;
    case "tool":
      return <ToolStepItem step={step} isRunning={isRunning} />;
    case "sources":
      return <SourcesStepItem sources={step.sources} />;
  }
};

const ModelTextStepItem = ({ text }: { text: string }) => {
  const [expanded, setExpanded] = useState(false);
  const toggleExpanded = () => setExpanded(!expanded);
  return <div className="px-0 py-[5px]">
    <div
      className="flex cursor-pointer gap-2 font-[family-name:'cronos-pro',serif] text-[15px] leading-[1.5] text-dim60 [&_.LlmTranscript-icon]:mt-[3px] [&_p]:mx-0 [&_p]:mt-0 [&_p]:mb-[0.5em] [&_p]:last:mb-0"
      role="button"
      tabIndex={0}
      aria-expanded={expanded}
      onClick={toggleExpanded}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggleExpanded();
        }
      }}
    >
      <ForumIcon icon="LightbulbChat" className={ICON_CLASSES} />
      <div
        className={classNames("min-w-0", !expanded && "line-clamp-3")}
        dangerouslySetInnerHTML={{ __html: sanitize(getMarkdownItNoMathjax().render(text)) }}
      />
    </div>
  </div>;
};

const ToolStepItem = ({ step, isRunning }: { step: ToolStep, isRunning: boolean }) => {
  const description = describeTool(step.call);
  const { result, links } = step;

  if (result?.type === "toolError") {
    return <div className={classNames(ROW_CLASSES, "px-0 py-[5px]")}>
      <ForumIcon icon="Warning" className="LlmTranscript-icon shrink-0 text-error-main [--icon-size:14px]" />
      <span className="shrink-0 text-error-main">{description.failedLabel}</span>
      {description.detail && <span className="min-w-0 truncate text-grey-500">{description.detail}</span>}
      <span className="flex max-w-[40%] shrink-0 items-center gap-1.5 overflow-hidden text-[13px] text-ellipsis whitespace-nowrap text-error-main">{result.text}</span>
    </div>;
  }

  if (!result) {
    return <div className={classNames(ROW_CLASSES, "px-0 py-[5px]")}>
      <ForumIcon icon={description.icon} className={ICON_CLASSES} />
      <span className={classNames("shrink-0", isRunning && SHIMMER_CLASSES)}>
        {isRunning ? description.inProgressLabel : description.label}
      </span>
      {description.detail && <span className="min-w-0 truncate text-grey-500">{description.detail}</span>}
    </div>;
  }

  const textOutput = links.length ? null : getResultText(result);
  if (!links.length && textOutput === null) {
    return <div className={classNames(ROW_CLASSES, "px-0 py-[5px]")}>
      <ForumIcon icon={description.icon} className={ICON_CLASSES} />
      <span className="shrink-0">{description.label}</span>
      {description.detail && <span className="min-w-0 truncate text-grey-500">{description.detail}</span>}
    </div>;
  }
  return <details className="px-0 py-[5px]">
    <summary className={classNames(ROW_CLASSES, "cursor-pointer hover:text-normal")}>
      <ForumIcon icon={description.icon} className={ICON_CLASSES} />
      <span className="shrink-0">{description.label}</span>
      {description.detail && <span className="min-w-0 truncate text-grey-500">{description.detail}</span>}
      <span className={META_CLASSES}>
        {links.length > 0 && <SiteMarkers urls={links.map((link) => link.url)} />}
        {links.length > 0 && `${links.length} ${links.length === 1 ? "result" : "results"}`}
        <span className={CHEVRON_CLASSES} />
      </span>
    </summary>
    <div className={BODY_CLASSES}>
      {links.length > 0
        ? <LinkList links={links} />
        : <pre className="m-0 max-h-80 overflow-auto rounded-sm bg-panel-darken04 px-3 py-2.5 font-mono text-[12px] leading-[1.5] wrap-anywhere whitespace-pre-wrap">{textOutput}</pre>}
    </div>
  </details>;
};

const SourcesStepItem = ({ sources }: { sources: LinkResult[] }) => {
  return <details className="px-0 py-[5px]">
    <summary className={classNames(ROW_CLASSES, "cursor-pointer hover:text-normal")}>
      <ForumIcon icon="ListBullet" className={ICON_CLASSES} />
      <span className="shrink-0">{sources.length} {sources.length === 1 ? "source" : "sources"}</span>
      <span className={META_CLASSES}><span className={CHEVRON_CLASSES} /></span>
    </summary>
    <div className={BODY_CLASSES}>
      <LinkList links={sources} />
    </div>
  </details>;
};

const LinkList = ({ links }: { links: LinkResult[] }) => {
  return <ol>
    {links.map(({ url, title }, index) => <li key={index}>
      <a href={url} target="_blank" rel="noopener noreferrer">{title}</a>
      <span className="ml-1 text-[12.5px] text-grey-500">{getHostname(url)}</span>
    </li>)}
  </ol>;
};

const SiteMarkers = ({ urls }: { urls: string[] }) => {
  const hostnames = [...new Set(urls.map(getHostname))].slice(0, MAX_SITE_MARKERS);
  return <span className="inline-flex" aria-hidden="true">
    {hostnames.map((hostname) => <span key={hostname} className="-ml-[5px] inline-flex size-[15px] items-center justify-center rounded-full border-[1.5px] border-(color:--lw-background-color-default) bg-grey-500 text-[8.5px] font-bold text-always-white uppercase first:ml-0">{hostname.replace(/^www\./, "").charAt(0)}</span>)}
  </span>;
};

function getTranscriptSteps(entries: LlmRunTranscriptEntryFragment[], finalResponse: string | null): TranscriptStep[] {
  const steps = entries.reduce<TranscriptStep[]>((stepsSoFar, entry) => {
    switch (entry.type) {
      case "reasoning":
      case "text":
        return addModelText(stepsSoFar, entry.type, entry.text ?? "");
      case "toolCall":
        return [...stepsSoFar, getToolStep(entry, entries)];
      case "source":
        return entry.url ? addSource(stepsSoFar, { url: entry.url, title: entry.title ?? entry.url }) : stepsSoFar;
      default:
        return stepsSoFar;
    }
  }, []);
  return steps.filter((step) => !isRepeatedResponse(step, finalResponse));
}

function addModelText(steps: TranscriptStep[], origin: ModelTextStep["origin"], text: string): TranscriptStep[] {
  const previous = steps[steps.length - 1];
  if (origin === "text" && previous?.kind === "modelText" && previous.origin === "text") {
    return [...steps.slice(0, -1), { ...previous, text: previous.text + text }];
  }
  return text.trim() ? [...steps, { kind: "modelText", origin, text }] : steps;
}

function isRepeatedResponse(step: TranscriptStep, finalResponse: string | null): boolean {
  return step.kind === "modelText" && step.origin === "text" && step.text.trim() === finalResponse?.trim();
}

function getToolStep(call: LlmRunTranscriptEntryFragment, entries: LlmRunTranscriptEntryFragment[]): ToolStep {
  const toolEntries = entries.filter((entry) => entry.toolCallId === call.toolCallId);
  const result = toolEntries.find((entry) => entry.type === "toolResult" || entry.type === "toolError") ?? null;
  const links = toolEntries
    .filter((entry) => entry.type === "resultLink")
    .flatMap((entry) => entry.url ? [{ url: entry.url, title: entry.title ?? entry.url }] : []);
  return { kind: "tool", call, result, links };
}

function addSource(steps: TranscriptStep[], source: LinkResult): TranscriptStep[] {
  const previous = steps[steps.length - 1];
  if (previous?.kind !== "sources") {
    return [...steps, { kind: "sources", sources: [source] }];
  }
  if (previous.sources.some(({ url }) => url === source.url)) {
    return steps;
  }
  return [...steps.slice(0, -1), { kind: "sources", sources: [...previous.sources, source] }];
}

interface ToolDescription {
  icon: ForumIconName,
  label: string,
  inProgressLabel: string,
  failedLabel: string,
  detail: string | null,
}

function describeTool({ toolName, query, url }: LlmRunTranscriptEntryFragment): ToolDescription {
  const shortUrl = url ? getShortUrl(url) : null;
  switch (toolName) {
    case "parallel_search":
      return { icon: "Search", label: "Searched the web", inProgressLabel: "Searching the web", failedLabel: "Couldn't search the web", detail: query };
    case "browserbase_fetch":
      return { icon: "Link", label: "Read", inProgressLabel: "Reading", failedLabel: "Couldn't open", detail: shortUrl };
    case "readLessWrong":
      return { icon: "Document", label: "Read", inProgressLabel: "Reading", failedLabel: "Couldn't open", detail: shortUrl };
    case "searchLessWrong":
    case "semanticSearchLessWrong":
      return { icon: "Book", label: "Searched LessWrong", inProgressLabel: "Searching LessWrong", failedLabel: "Couldn't search LessWrong", detail: query };
    default: {
      const name = toolName ?? "Tool";
      return { icon: "Settings", label: name, inProgressLabel: name, failedLabel: `${name} failed`, detail: null };
    }
  }
}

function getResultText(result: LlmRunTranscriptEntryFragment): string | null {
  const text = result.text;
  if (text === null) {
    return null;
  }
  return text.length > MAX_TOOL_RESULT_CHARACTERS
    ? `${text.slice(0, MAX_TOOL_RESULT_CHARACTERS)}\n\n[Truncated]`
    : text;
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function getShortUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, "");
}

export default LlmTranscript;
