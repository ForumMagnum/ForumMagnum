"use client";

import { AI_DIGEST_CLEAR_HISTORY_MAX_DAYS } from "@/lib/aiDigest/constants";
import React, { useState } from "react";
import { useMutation } from "@apollo/client/react";
import classNames from "classnames";
import { gql } from "@/lib/generated/gql-codegen";
import type { AiDigestEmailSamplePreviewQueryQuery } from "@/lib/generated/gql-codegen/graphql";
import { useQuery } from "@/lib/crud/useQuery";
import { useSubscribedLocation, useNavigate } from "@/lib/routeUtil";
import { userIsAdmin } from "@/lib/vulcan-users/permissions";
import { defineStyles, useStyles } from "@/components/hooks/useStyles";
import ErrorAccessDenied from "@/components/common/ErrorAccessDenied";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import SingleColumnSection from "@/components/common/SingleColumnSection";
import { useCurrentUser } from "@/components/common/withUser";
import UsersSearchAutoComplete from "@/components/search/UsersSearchAutoComplete";
import Loading from "@/components/vulcan-core/Loading";
import {
  EmailPreviewBody,
  EmailPreviewHeaders,
  MOBILE_EMAIL_PREVIEW_WIDTH,
  type EmailPreviewViewport,
} from "./EmailPreview";

const GenerateAiDigestEmailSamplesMutation = gql(`
  mutation GenerateAiDigestEmailSamplesMutation(
    $userSlug: String!
    $count: Int
    $countsTowardHistory: Boolean
  ) {
    GenerateAiDigestIssues(
      userSlug: $userSlug
      count: $count
      countsTowardHistory: $countsTowardHistory
    )
  }
`);

const DigestPreviewReaderQuery = gql(`
  query DigestPreviewReaderQuery($userSlug: String!) {
    users(selector: { usersProfile: { slug: $userSlug } }, limit: 1, enableTotal: false) {
      results {
        _id
      }
    }
  }
`);

const AiDigestEmailSamplesQuery = gql(`
  query AiDigestEmailSamplesQuery($recipientId: String!, $limit: Int) {
    aiDigestIssues(
      selector: { recipientIssues: { recipientId: $recipientId } }
      limit: $limit
      enableTotal: false
    ) {
      results {
        ...AiDigestIssuesList
      }
    }
  }
`);

const ClearAiDigestEmailSampleHistoryMutation = gql(`
  mutation ClearAiDigestEmailSampleHistoryMutation($userSlug: String!, $days: Int!) {
    ClearAiDigestRecommendationHistory(userSlug: $userSlug, days: $days)
  }
`);

const AiDigestEmailSamplePreviewQuery = gql(`
  query AiDigestEmailSamplePreviewQuery($issueId: String!) {
    AiDigestEmailSamplePreview(issueId: $issueId) {
      email {
        to
        subject
        html
        text
      }
      durationMs
      calls {
        purpose
        modelId
        promptVersion
        systemPrompt
        prompt
        inputTokenCount
        outputTokenCount
        uncachedInputTokenCount
        cacheReadInputTokenCount
        cacheWriteInputTokenCount
        costUsd
        toolCalls {
          toolName
          input
        }
      }
    }
  }
`);

const DEFAULT_SAMPLE_COUNT = 3;
const DEFAULT_HISTORY_CLEAR_DAYS = 30;
const STORED_SAMPLE_LIMIT = 50;
const SAMPLE_LIST_DATE_FORMATTER = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

type SamplePreviewView = "html" | "text" | "metadata";
const SAMPLE_PREVIEW_VIEWS: SamplePreviewView[] = ["html", "text", "metadata"];
const VIEWPORT_OPTIONS: { viewport: EmailPreviewViewport; label: string }[] = [
  { viewport: "desktop", label: "Desktop" },
  { viewport: "mobile", label: `Mobile ${MOBILE_EMAIL_PREVIEW_WIDTH}px` },
];

const styles = defineStyles("DigestEmailPreviewPage", (theme: ThemeType) => ({
  userSearch: {
    minHeight: 36,
    boxSizing: "border-box",
    padding: "1px 10px 0",
    border: theme.palette.border.normal,
    borderRadius: 3,
    background: theme.palette.panelBackground.default,
    "& .react-autosuggest__container": {
      width: "100%",
    },
    "& .react-autosuggest__container > *": {
      width: "100%",
    },
    "& input": {
      width: "100%",
    },
  },
}));

const TOOLBAR_OPTION_CLASSES = "col-span-full flex cursor-pointer items-center gap-[7px] text-[12px] text-grey-600 [&_input]:m-0";
const LABEL_CLASSES = "text-[11px] font-bold tracking-[0.06em] text-grey-600 uppercase";
const BUTTON_CLASSES = "h-9 cursor-pointer rounded-sm border px-3.5 py-[7px] text-[14px] whitespace-nowrap disabled:cursor-default disabled:opacity-60";
const GENERATION_STATUS_CLASSES = "mx-0 mt-0 mb-[18px] border-l-[3px] border-primary-main bg-grey-200 px-3 py-2.5 text-[13px]";
const PREVIEW_TAB_CLASSES = "cursor-pointer rounded-sm border-none px-[9px] py-[5px] text-[12px]";
const PREVIEW_TAB_SELECTED_CLASSES = "bg-grey-200 font-semibold text-primary-main";
const EMPTY_STATE_CLASSES = "p-6 text-center text-[13px] text-grey-600";

function formatSampleListDate(createdAt: string): string {
  return SAMPLE_LIST_DATE_FORMATTER.format(new Date(createdAt));
}

function formatGenerationDuration(durationMs: number): string {
  const totalSeconds = Math.round(durationMs / 1_000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) {
    return `${seconds} sec`;
  }
  return seconds === 0 ? `${minutes} min` : `${minutes} min ${seconds} sec`;
}

function formatSelectionCost(costUsd: number | null): string {
  return costUsd === null ? "Not reported" : `$${costUsd.toFixed(4)}`;
}

function modelCallMetadata(call: AiDigestEmailSamplePreviewQueryQuery["AiDigestEmailSamplePreview"]["calls"][number]): Array<[string, React.ReactNode]> {
  return [
    [`${call.purpose} model`, `${call.modelId} (${call.promptVersion})`],
    [`${call.purpose} input tokens`, call.inputTokenCount ?? "Not reported"],
    [`${call.purpose} output tokens`, call.outputTokenCount ?? "Not reported"],
    [`${call.purpose} uncached input`, call.uncachedInputTokenCount ?? "Not reported"],
    [`${call.purpose} cache read`, call.cacheReadInputTokenCount ?? "Not reported"],
    [`${call.purpose} cache write`, call.cacheWriteInputTokenCount ?? "Not reported"],
    [`${call.purpose} cost`, formatSelectionCost(call.costUsd)],
  ];
}

function ViewportToggle({ viewport, setViewport }: {
  viewport: EmailPreviewViewport;
  setViewport: (viewport: EmailPreviewViewport) => void;
}) {
  return (
    <div className="flex shrink-0 gap-1 border-l border-grey-alpha/20 pl-2.5 max-sm:border-l-0 max-sm:pl-0" role="group" aria-label="Preview viewport">
      {VIEWPORT_OPTIONS.map((option) => (
        <button
          key={option.viewport}
          type="button"
          aria-pressed={viewport === option.viewport}
          className={classNames(
            PREVIEW_TAB_CLASSES,
            viewport === option.viewport ? PREVIEW_TAB_SELECTED_CLASSES : "bg-transparent text-grey-600",
          )}
          onClick={() => setViewport(option.viewport)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default function DigestEmailPreviewPage() {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const { pathname, query } = useSubscribedLocation();
  const navigate = useNavigate();
  const [samplePreviewView, setSamplePreviewView] = useState<SamplePreviewView>("html");
  const [promptsExpanded, setPromptsExpanded] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<EmailPreviewViewport>("desktop");
  const activeSlug = query.user?.trim() || currentUser?.slug || "";
  const [includeNonAdmins, setIncludeNonAdmins] = useState(false);
  const [sampleCount, setSampleCount] = useState(DEFAULT_SAMPLE_COUNT);
  const [countsTowardHistory, setCountsTowardHistory] = useState(true);
  const [historyClearDays, setHistoryClearDays] = useState(DEFAULT_HISTORY_CLEAR_DAYS);
  const [historyMessage, setHistoryMessage] = useState<string | null>(null);
  const [generateSamples, {
    loading: samplesLoading,
    error: samplesError,
  }] = useMutation(GenerateAiDigestEmailSamplesMutation);
  const [clearSampleHistory, {
    loading: historyClearLoading,
    error: historyClearError,
  }] = useMutation(ClearAiDigestEmailSampleHistoryMutation);
  const { data: readerData } = useQuery(DigestPreviewReaderQuery, {
    variables: { userSlug: activeSlug },
    skip: !activeSlug,
    ssr: false,
  });
  const recipientId = readerData?.users?.results?.[0]?._id ?? null;
  const {
    data: storedSamplesData,
    loading: storedSamplesLoading,
    error: storedSamplesError,
    refetch: refetchStoredSamples,
  } = useQuery(AiDigestEmailSamplesQuery, {
    variables: {
      recipientId: recipientId ?? "",
      limit: STORED_SAMPLE_LIMIT,
    },
    skip: !recipientId,
    ssr: false,
    fetchPolicy: "network-only",
  });

  const storedSamples = storedSamplesData?.aiDigestIssues?.results ?? [];
  const effectiveSelectedIssueId = query.issue || storedSamples[0]?._id || null;
  const {
    data: selectedSampleData,
    loading: selectedSampleLoading,
    error: selectedSampleError,
  } = useQuery(AiDigestEmailSamplePreviewQuery, {
    variables: {
      issueId: effectiveSelectedIssueId ?? "",
    },
    skip: !effectiveSelectedIssueId,
    ssr: false,
    fetchPolicy: "network-only",
  });

  const selectedSampleSummary = storedSamples.find(
    (sample) => sample._id === effectiveSelectedIssueId,
  ) ?? null;

  const selectIssue = (issueId: string | null, userSlug = activeSlug) => {
    const search = new URLSearchParams({ user: userSlug });
    if (issueId) {
      search.set("issue", issueId);
    }
    setPromptsExpanded(false);
    navigate({ pathname, search: `?${search}` }, { replace: true, scroll: false });
  };

  const handleGenerateSamples = () => {
    setHistoryMessage(null);
    void generateSamples({
      variables: {
        userSlug: activeSlug,
        count: sampleCount,
        countsTowardHistory,
      },
    }).then(({ data: generatedData }) => {
      const newestIssueId = generatedData?.GenerateAiDigestIssues[0] ?? null;
      selectIssue(newestIssueId);
      void refetchStoredSamples();
    }, () => undefined);
  };

  const handleClearSampleHistory = () => {
    if (!window.confirm(`Reset ${activeSlug}'s recommendation history from the last ${historyClearDays} days? Saved issues will remain.`)) {
      return;
    }
    setHistoryMessage(null);
    void clearSampleHistory({
      variables: {
        userSlug: activeSlug,
        days: historyClearDays,
      },
    }).then(({ data: clearData }) => {
      const clearedCount = clearData?.ClearAiDigestRecommendationHistory ?? 0;
      selectIssue(null);
      setHistoryMessage(`Reset recommendation history for ${clearedCount} issue(s) for ${activeSlug}.`);
      void refetchStoredSamples();
    }, () => undefined);
  };

  const handleSelectReader = (_userId: string, { slug }: SearchUser) => {
    setHistoryMessage(null);
    selectIssue(null, slug);
    if (slug === activeSlug) {
      void refetchStoredSamples();
    }
  };

  if (!userIsAdmin(currentUser)) {
    return (
      <ErrorAccessDenied explanation="You must be logged in as an admin to use this page." />
    );
  }

  const selectedSampleDetails = selectedSampleData?.AiDigestEmailSamplePreview;
  const selectedSample = selectedSampleDetails?.email;

  const metadata: Array<[string, React.ReactNode]> = selectedSampleSummary && selectedSampleDetails ? [
    ["Generated", new Date(selectedSampleSummary.createdAt).toLocaleString()],
    ["Reader", activeSlug],
    ["Recipient", selectedSampleDetails.email.to],
    ["Recommendation history", selectedSampleSummary.countsTowardHistory ? "Counted" : "Scratch sample (not counted)"],
    ["Generation time", formatGenerationDuration(selectedSampleDetails.durationMs)],
    ...selectedSampleDetails.calls.flatMap(modelCallMetadata),
    ["Issue ID", selectedSampleSummary._id],
  ] : [];
  const storedPrompts = (selectedSampleDetails?.calls ?? []).flatMap((call) => [
    { label: `${call.purpose} system prompt`, text: call.systemPrompt },
    { label: `${call.purpose} user prompt`, text: call.prompt },
    ...(call.toolCalls.length > 0
      ? [{
        label: `${call.purpose} tool calls`,
        text: call.toolCalls.map(({ toolName, input }) => `${toolName} ${input}`).join("\n"),
      }]
      : []),
  ]);

  return (
    <SingleColumnSection className="w-[calc(100vw_-_48px)]! max-w-[1180px]! max-md:w-[calc(100vw_-_24px)]!">
      <header className="mx-0 mt-9 mb-[22px] border-b border-grey-alpha/20">
        <div className="text-[11px] font-bold tracking-[0.14em] text-grey-600 uppercase">Internal tool</div>
        <h1 className="mx-0 mt-[5px] mb-1.5 text-[30px] leading-[1.15]">AI digest workbench</h1>
        <p className="mx-0 mt-0 mb-5 max-w-[720px] text-[14px] text-grey-600">
          Generate, compare, and inspect personalized LessWrong digests.
          Samples are stored as reusable issues.
        </p>
      </header>

      <>
          <div className="mb-[18px] grid grid-cols-[minmax(220px,1fr)_120px_auto] items-end gap-3 border border-grey-alpha/20 bg-panel-default p-3.5 max-md:grid-cols-[1fr_1fr] max-sm:grid-cols-[1fr]">
            <div className="flex flex-col gap-[5px]">
              <span className={LABEL_CLASSES}>Reader</span>
              <div className={classes.userSearch}>
                <ErrorBoundary>
                  <UsersSearchAutoComplete
                    clickAction={handleSelectReader}
                    label={`Search for a reader (current: ${activeSlug})`}
                    facetFilters={includeNonAdmins ? undefined : { isAdmin: true }}
                  />
                </ErrorBoundary>
              </div>
            </div>
            <label className="flex flex-col gap-[5px]">
              <span className={LABEL_CLASSES}>New samples</span>
              <select
                className="h-9 rounded-sm border border-grey-alpha/20 bg-panel-default px-2.5 py-[7px] text-[14px]"
                value={sampleCount}
                onChange={(event) => setSampleCount(Number(event.target.value))}
                disabled={samplesLoading}
              >
                <option value={1}>1 sample</option>
                <option value={2}>2 samples</option>
                <option value={3}>3 samples</option>
              </select>
            </label>
            <button
              className={classNames(
                BUTTON_CLASSES,
                "border-primary-main bg-primary-main font-semibold text-primary-contrast-text",
              )}
              type="button"
              onClick={handleGenerateSamples}
              disabled={samplesLoading}
            >
              {samplesLoading ? "Generating…" : `Generate ${sampleCount}`}
            </button>
            <label className={TOOLBAR_OPTION_CLASSES}>
              <input
                type="checkbox"
                checked={includeNonAdmins}
                onChange={(event) => setIncludeNonAdmins(event.target.checked)}
              />
              <span>Include non-admins in reader search</span>
            </label>
            <label className={TOOLBAR_OPTION_CLASSES}>
              <input
                type="checkbox"
                checked={countsTowardHistory}
                disabled={samplesLoading}
                onChange={(event) => setCountsTowardHistory(event.target.checked)}
              />
              <span>Count generated samples toward recommendation history</span>
            </label>
          </div>

          <div className="mx-0 -mt-[7px] mb-[18px] flex items-center justify-end gap-2 text-[11px] text-grey-600 max-sm:flex-col max-sm:items-stretch">
            <span>Clear counted history for {activeSlug} from the last</span>
            <input
              className="box-border h-[30px] w-16 rounded-sm border border-grey-alpha/20 bg-panel-default px-[7px] py-[5px] text-normal"
              type="number"
              min={1}
              max={AI_DIGEST_CLEAR_HISTORY_MAX_DAYS}
              value={historyClearDays}
              disabled={historyClearLoading}
              aria-label="Days of recommendation history to clear"
              onChange={(event) => {
                const days = Number(event.target.value);
                setHistoryClearDays(Math.max(1, Math.min(AI_DIGEST_CLEAR_HISTORY_MAX_DAYS, days)));
              }}
            />
            <span>days</span>
            <button
              type="button"
              className={classNames(BUTTON_CLASSES, "border-grey-alpha/20 bg-panel-default")}
              disabled={historyClearLoading}
              onClick={handleClearSampleHistory}
            >
              {historyClearLoading ? "Clearing…" : "Clear history"}
            </button>
          </div>

          {samplesLoading && (
            <div className={GENERATION_STATUS_CLASSES}>
              Generating {sampleCount} {sampleCount === 1 ? "sample" : "samples"} in
              parallel. This usually takes under a minute.
            </div>
          )}
          {samplesError && (
            <p className="text-error-main">
              Could not generate samples: {samplesError.message}
            </p>
          )}
          {historyClearError && (
            <p className="text-error-main">
              Could not clear recommendation history: {historyClearError.message}
            </p>
          )}
          {historyMessage && (
            <div className={GENERATION_STATUS_CLASSES}>{historyMessage}</div>
          )}

          <div className="grid grid-cols-[310px_minmax(0,1fr)] items-start gap-[18px] max-lg:grid-cols-[1fr]">
            <aside className="sticky top-[72px] border border-grey-alpha/20 bg-panel-default max-lg:tw-static">
              <div className="flex items-baseline justify-between border-b border-grey-alpha/20 px-3.5 py-3">
                <h2 className="m-0 text-[14px]">{activeSlug}</h2>
                <span className="text-[12px] text-grey-600">
                  {storedSamples.length} stored
                </span>
              </div>
              {storedSamplesLoading && <Loading />}
              {storedSamplesError && (
                <p className="text-error-main">
                  Could not load samples: {storedSamplesError.message}
                </p>
              )}
              {!storedSamplesLoading && !storedSamplesError && storedSamples.length === 0 && (
                <div className={EMPTY_STATE_CLASSES}>No stored samples for this reader.</div>
              )}
              {storedSamples.length > 0 && (
                <div className="max-h-[calc(100vh_-_250px)] overflow-y-auto max-lg:max-h-[300px]">
                  {storedSamples.map((sample) => (
                    <button
                      key={sample._id}
                      type="button"
                      className={classNames(
                        "flex w-full cursor-pointer items-center justify-between gap-2.5 border-t-0 border-r-0 border-b border-l-[3px] border-b-grey-alpha/20 py-3 pr-3.5 pl-[11px] text-left hover:bg-grey-200",
                        sample._id === effectiveSelectedIssueId ? "border-l-primary-main bg-grey-200" : "border-l-transparent bg-transparent",
                      )}
                      onClick={() => selectIssue(sample._id)}
                    >
                      <span className="min-w-0 flex-1 truncate text-[13px] leading-[1.35] font-semibold">
                        {sample.subject}
                        {!sample.countsTowardHistory && (
                          <> <span className="text-[10px] font-medium text-grey-600 uppercase">scratch</span></>
                        )}
                      </span>
                      <span className="shrink-0 text-[11px] whitespace-nowrap text-grey-600">
                        {formatSampleListDate(sample.createdAt)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </aside>

            <main className="min-w-0 border border-grey-alpha/20 bg-panel-default">
              <div className="flex min-h-12 items-center justify-between gap-4 border-b border-grey-alpha/20 px-3.5 py-0 max-md:flex-col max-md:items-start max-md:p-3">
                <div className="min-w-0 truncate text-[13px] font-semibold">
                  {selectedSampleSummary?.subject ?? "Select a stored sample"}
                </div>
                <div className="flex shrink-0 items-center gap-2.5 max-sm:flex-col max-sm:items-start">
                  <div className="flex shrink-0 gap-1" role="tablist" aria-label="Preview format">
                    {SAMPLE_PREVIEW_VIEWS.map((previewView) => (
                      <button
                        key={previewView}
                        type="button"
                        role="tab"
                        aria-selected={samplePreviewView === previewView}
                        className={classNames(
                          PREVIEW_TAB_CLASSES,
                          samplePreviewView === previewView ? PREVIEW_TAB_SELECTED_CLASSES : "bg-transparent text-grey-600",
                        )}
                        onClick={() => setSamplePreviewView(previewView)}
                      >
                        {previewView === "html"
                          ? "Email"
                          : previewView === "text" ? "Plain text" : "Metadata"}
                      </button>
                    ))}
                  </div>
                  {samplePreviewView === "html" && (
                    <ViewportToggle
                      viewport={previewViewport}
                      setViewport={setPreviewViewport}
                    />
                  )}
                  {selectedSampleSummary && (
                    <button
                      type="button"
                      className="cursor-pointer rounded-sm border border-grey-alpha/20 bg-transparent px-[9px] py-[5px] text-[12px] text-grey-600"
                      aria-expanded={promptsExpanded}
                      onClick={() => setPromptsExpanded(!promptsExpanded)}
                    >
                      {promptsExpanded ? "Hide prompts" : "Show prompts"}
                    </button>
                  )}
                </div>
              </div>
              {promptsExpanded && selectedSampleDetails && (
                <div className="border-b border-grey-alpha/20 bg-grey-200 px-[18px] py-3.5">
                  {storedPrompts.map(({ label, text }) => (
                    <section key={label} className="[&+&]:mt-[18px]">
                      <h3 className="mx-0 mt-0 mb-1.5 text-[12px] font-bold tracking-[0.06em] uppercase">{label}</h3>
                      <pre className="m-0 font-[family-name:Menlo,Consolas,monospace] text-[11px] leading-[1.5] wrap-anywhere whitespace-pre-wrap">{text}</pre>
                    </section>
                  ))}
                </div>
              )}
              <div className="min-h-[560px] overflow-hidden p-3.5">
                {selectedSampleLoading && <Loading />}
                {selectedSampleError && (
                  <p className="text-error-main">
                    Could not render stored sample: {selectedSampleError.message}
                  </p>
                )}
                {!selectedSampleLoading && !selectedSample && (
                  <div className={EMPTY_STATE_CLASSES}>
                    Choose a saved issue from the list or generate a new one.
                  </div>
                )}
                {!selectedSampleLoading && selectedSample && samplePreviewView !== "metadata" && (
                  <>
                    <EmailPreviewHeaders email={selectedSample} />
                    <EmailPreviewBody
                      email={selectedSample}
                      bodyView={samplePreviewView}
                      colorMode="light"
                      viewport={previewViewport}
                      fullHeight
                    />
                  </>
                )}
                {selectedSampleSummary && selectedSample && samplePreviewView === "metadata" && (
                  <dl className="m-0 grid grid-cols-[130px_minmax(0,1fr)] gap-x-[18px] gap-y-3 p-2 text-[13px] wrap-anywhere max-sm:grid-cols-[1fr] max-sm:gap-1">
                    {metadata.map(([label, value]) => (
                      <React.Fragment key={label}>
                        <dt className="font-semibold text-grey-600">{label}</dt>
                        <dd className="m-0">{value}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                )}
              </div>
            </main>
          </div>
      </>
    </SingleColumnSection>
  );
}
