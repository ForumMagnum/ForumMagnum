"use client";

import { AI_DIGEST_CLEAR_HISTORY_MAX_DAYS, AI_DIGEST_PERSONAL_INSTRUCTIONS_MAX_LENGTH } from "@/lib/aiDigest/constants";
import React, { useState } from "react";
import classNames from 'classnames';
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";
import { useQuery } from "@/lib/crud/useQuery";
import { userIsAdmin } from "@/lib/vulcan-users/permissions";
import type { SettingsOption } from "@/lib/collections/posts/dropdownOptions";
import ErrorAccessDenied from "@/components/common/ErrorAccessDenied";
import ForumDropdown from "@/components/common/ForumDropdown";
import SingleColumnSection from "@/components/common/SingleColumnSection";
import { useCurrentUser } from "@/components/common/withUser";
import { useUpdateCurrentUser } from "@/components/hooks/useUpdateCurrentUser";
import { useMessages } from "@/components/common/withMessages";
import Loading from "@/components/vulcan-core/Loading";
import { AiDigestIssueView } from "./AiDigestIssueView";

const ContentForYouOverviewQuery = gql(`
  query ContentForYouOverview($userId: String!, $limit: Int) {
    user(selector: { _id: $userId }) {
      result {
        _id
        aiDigestPersonalInstructions
      }
    }
    aiDigestIssues(
      selector: { recipientIssues: { recipientId: $userId } }
      limit: $limit
      enableTotal: false
    ) {
      results {
        ...AiDigestIssuesList
      }
    }
  }
`);

const ContentForYouIssueQuery = gql(`
  query ContentForYouIssueQuery($issueId: String!) {
    aiDigestIssue(selector: { _id: $issueId }) {
      result {
        ...AiDigestIssuesContent
      }
    }
  }
`);

const UpdateContentForYouInstructionsMutation = gql(`
  mutation UpdateContentForYouInstructions(
    $selector: SelectorInput!
    $data: UpdateUserDataInput!
  ) {
    updateUser(selector: $selector, data: $data) {
      data {
        _id
        aiDigestPersonalInstructions
      }
    }
  }
`);

const GenerateContentForYouIssueMutation = gql(`
  mutation GenerateContentForYouIssueMutation($countsTowardHistory: Boolean) {
    GenerateAiDigestIssues(countsTowardHistory: $countsTowardHistory)
  }
`);

const ClearContentForYouRecommendationHistoryMutation = gql(`
  mutation ClearContentForYouRecommendationHistoryMutation($days: Int!) {
    ClearAiDigestRecommendationHistory(days: $days)
  }
`);

const ISSUE_LIMIT = 24;
const CHARACTER_COUNT_VISIBLE_FROM = AI_DIGEST_PERSONAL_INSTRUCTIONS_MAX_LENGTH * 0.8;
const DEFAULT_HISTORY_CLEAR_DAYS = 30;
const GENERATION_TIME_FORMATTER = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

interface InstructionsEditorProps {
  savedInstructions: string;
  disabled: boolean;
  saveLoading: boolean;
  generationLoading: boolean;
  isAdmin: boolean;
  message: string | null;
  errorMessage: string | null;
  onSaveAndGenerate: (instructions: string, countsTowardHistory: boolean) => void;
}

function formatGenerationTime(timestamp: string): string {
  return GENERATION_TIME_FORMATTER.format(new Date(timestamp));
}

function InstructionsEditor({
  savedInstructions,
  disabled,
  saveLoading,
  generationLoading,
  isAdmin,
  message,
  errorMessage,
  onSaveAndGenerate,
}: InstructionsEditorProps) {
  const [editedInstructions, setEditedInstructions] = useState<string | null>(null);
  const [countsTowardHistory, setCountsTowardHistory] = useState(true);
  const instructions = editedInstructions ?? savedInstructions;
  const isBusy = saveLoading || generationLoading;

  const handleSaveAndGenerate = () => {
    onSaveAndGenerate(instructions.trim(), countsTowardHistory);
  };

  return (
    <section className="mb-9" aria-labelledby="digest-instructions-heading">
      <h2 id="digest-instructions-heading" className="mx-0 mt-0 mb-2.5 text-[12px] leading-[1.2] font-semibold tracking-[1.4px] text-grey-800 uppercase">
        Tune your recommendations
      </h2>
      <textarea
        className="box-border block min-h-[120px] w-full resize-y rounded-sm border border-grey-alpha/20 bg-panel-default px-3.5 py-[13px] text-[14px] leading-[1.5] text-normal outline-none focus:border-primary-main focus:shadow-[0_0_0_2px_var(--lw-background-color-primary-translucent)] disabled:opacity-60"
        value={instructions}
        maxLength={AI_DIGEST_PERSONAL_INSTRUCTIONS_MAX_LENGTH}
        disabled={disabled}
        onChange={(event) => setEditedInstructions(event.target.value)}
        placeholder="For example: More technical alignment work and decision theory. Include good comments I may have missed. Fewer introductory AI governance posts."
        aria-label="Personal instructions for Content for You"
      />
      <div className="mt-3 flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-start">
        <span className="text-[11px] leading-[1.45] whitespace-nowrap text-grey-600">
          {instructions.length > CHARACTER_COUNT_VISIBLE_FROM
            && `${instructions.length.toLocaleString()} / ${AI_DIGEST_PERSONAL_INSTRUCTIONS_MAX_LENGTH.toLocaleString()}`}
        </span>
        <div className="flex shrink-0 items-center gap-3.5">
          {isAdmin && (
            <label className="flex cursor-pointer items-center gap-[7px] text-[12px] leading-[1.4] text-grey-800 [&_input]:m-0">
              <input
                type="checkbox"
                checked={countsTowardHistory}
                disabled={disabled || isBusy}
                onChange={(event) => setCountsTowardHistory(event.target.checked)}
              />
              <span>Counts toward history</span>
            </label>
          )}
          <button
            type="button"
            className="min-h-9 cursor-pointer rounded-[4px] border-none bg-primary-main px-5 py-2 text-[13px] font-medium tracking-[0.5px] text-primary-contrast-text uppercase shadow-[0_1px_3px_--alpha(var(--lw-color-grey-alpha)/15%)] hover:bg-primary-dark disabled:cursor-default disabled:opacity-50"
            disabled={disabled || isBusy}
            onClick={handleSaveAndGenerate}
          >
            {isBusy ? "Generating…" : "Save & generate"}
          </button>
        </div>
      </div>
      <div className="mt-2.5 text-[12px] leading-[1.45]" aria-live="polite">
        {isBusy && (
          <div className="text-grey-800">
            This usually takes under a minute. You will be notified when it completes.
          </div>
        )}
        {message && <div className="font-semibold text-primary-dark">{message}</div>}
        {errorMessage && <div className="text-error-main">{errorMessage}</div>}
      </div>
    </section>
  );
}

export function ContentForYouPage() {
  const currentUser = useCurrentUser();
  const hasAccess = userIsAdmin(currentUser);
  const isAdmin = userIsAdmin(currentUser);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [historyClearDays, setHistoryClearDays] = useState(DEFAULT_HISTORY_CLEAR_DAYS);
  const updateCurrentUser = useUpdateCurrentUser();
  const { flash } = useMessages();
  const [subscriptionUpdating, setSubscriptionUpdating] = useState(false);
  const isSubscribed = !!currentUser?.emailSubscribedToAiDigest;
  const {
    data: overviewData,
    loading: overviewLoading,
    error: overviewError,
    refetch: refetchOverview,
  } = useQuery(ContentForYouOverviewQuery, {
    variables: {
      userId: currentUser?._id ?? "",
      limit: ISSUE_LIMIT,
    },
    skip: !hasAccess,
    ssr: false,
    fetchPolicy: "network-only",
  });
  const [updateInstructions, {
    loading: saveLoading,
    error: saveError,
  }] = useMutation(UpdateContentForYouInstructionsMutation);
  const [generateIssue, {
    loading: generationLoading,
    error: generationError,
  }] = useMutation(GenerateContentForYouIssueMutation);
  const [clearRecommendationHistory, {
    loading: historyClearLoading,
    error: historyClearError,
  }] = useMutation(ClearContentForYouRecommendationHistoryMutation);

  const issues = overviewData?.aiDigestIssues?.results ?? [];
  const effectiveIssueId = selectedIssueId ?? issues[0]?._id ?? null;
  const generationOptions: Record<string, SettingsOption> = Object.fromEntries(
    issues.map((issue) => [issue._id, {
      label: `${isAdmin && !issue.countsTowardHistory ? "Not counted · " : ""}${formatGenerationTime(issue.createdAt)} · ${issue.subject}`,
      shortLabel: formatGenerationTime(issue.createdAt),
    }]),
  );
  if (selectedIssueId && !generationOptions[selectedIssueId]) {
    generationOptions[selectedIssueId] = { label: "New recommendations" };
  }
  const {
    data: issueData,
    loading: issueLoading,
    error: issueError,
  } = useQuery(ContentForYouIssueQuery, {
    variables: { issueId: effectiveIssueId ?? "" },
    skip: !hasAccess || !effectiveIssueId,
    ssr: false,
    fetchPolicy: "network-only",
  });

  const handleSaveAndGenerate = (
    instructions: string,
    countsTowardHistory: boolean,
  ) => {
    if (!currentUser) {
      return;
    }
    setMessage(null);
    void updateInstructions({
      variables: {
        selector: { _id: currentUser._id },
        data: {
          aiDigestPersonalInstructions: instructions || null,
        },
      },
    }).then(() => generateIssue({
      variables: {
        countsTowardHistory,
      },
    })).then(({ data }) => {
      const newIssueId = data?.GenerateAiDigestIssues[0] ?? null;
      setSelectedIssueId(newIssueId);
      setMessage("Your new recommendations are ready.");
      void refetchOverview();
    }, () => undefined);
  };

  const handleToggleSubscription = () => {
    const subscribing = !isSubscribed;
    setSubscriptionUpdating(true);
    void updateCurrentUser({
      emailSubscribedToAiDigest: subscribing,
    }).then(() => {
      flash({
        messageString: subscribing ? "You are now subscribed" : "You are now unsubscribed",
        type: "success",
      });
    }, () => {
      flash({
        messageString: "Could not update subscription",
        type: "error",
      });
    }).finally(() => setSubscriptionUpdating(false));
  };

  const handleClearRecommendationHistory = () => {
    if (!window.confirm(`Reset recommendation history from the last ${historyClearDays} days? Saved issues will remain.`)) {
      return;
    }
    setMessage(null);
    void clearRecommendationHistory({
      variables: {
        days: historyClearDays,
      },
    }).then(({ data }) => {
      const clearedCount = data?.ClearAiDigestRecommendationHistory ?? 0;
      setSelectedIssueId(null);
      setMessage(`Reset recommendation history for ${clearedCount} issue(s).`);
      void refetchOverview();
    }, () => undefined);
  };

  if (!hasAccess) {
    return (
      <ErrorAccessDenied explanation="Content for You is currently available only to admin accounts." />
    );
  }

  const savedInstructions =
    overviewData?.user?.result?.aiDigestPersonalInstructions ?? "";
  const selectedIssue = issueData?.aiDigestIssue?.result;
  const mutationError = saveError ?? generationError ?? historyClearError;

  return (
    <SingleColumnSection className={classNames(
      "w-[calc(100vw_-_32px)]! max-w-[760px]! pb-20 font-sans max-sm:w-[calc(100vw_-_20px)]!",
      // Form controls don't inherit fonts by default
      "[&_button]:[font-family:inherit] [&_input]:[font-family:inherit] [&_select]:[font-family:inherit] [&_textarea]:[font-family:inherit]",
    )}>
      <h1 className="mx-0 mt-[18px] mb-2 font-header text-[30px] leading-[1.2] font-medium">Content for You</h1>
      <p className="mx-0 mt-0 mb-[30px] text-[15px] leading-[1.55] text-grey-800">
        Personalized reading for you based on your read and upvote history.{" "}
        <button
          type="button"
          className="cursor-pointer border-none bg-transparent p-0 text-primary-main [font:inherit] hover:text-primary-dark disabled:cursor-default disabled:opacity-70"
          onClick={handleToggleSubscription}
          disabled={subscriptionUpdating}
        >
          {isSubscribed ? "You are subscribed" : "Click here to subscribe"}
        </button>{" "}
        {isSubscribed
          ? "and will receive an email every couple of days."
          : "to an email every couple of days."}
      </p>

      <InstructionsEditor
        savedInstructions={savedInstructions}
        disabled={overviewLoading}
        saveLoading={saveLoading}
        generationLoading={generationLoading}
        isAdmin={isAdmin}
        message={message}
        errorMessage={mutationError?.message ?? null}
        onSaveAndGenerate={handleSaveAndGenerate}
      />

      {overviewError && (
        <p className="text-error-main">Could not load Content for You: {overviewError.message}</p>
      )}

      {!overviewLoading && !overviewError && !effectiveIssueId && (
        <div className="border-t border-grey-alpha/20 px-6 py-[50px] text-center text-grey-600">
          Press Save &amp; generate to create your first personalized reading list.
        </div>
      )}

      {effectiveIssueId && (
        <>
          <div className="mb-1 flex items-center justify-end gap-2.5">
            <ForumDropdown
              value={effectiveIssueId ?? ""}
              options={generationOptions}
              onSelect={setSelectedIssueId}
              menuPlacement="bottom-end"
              className="shrink-0"
            />
          </div>

          {issueLoading && <Loading />}
          {issueError && (
            <p className="text-error-main">Could not load this content: {issueError.message}</p>
          )}
          {!issueLoading && selectedIssue && (
            <AiDigestIssueView
              spec={selectedIssue.spec}
              personalInstructions={selectedIssue.spec.personalInstructions}
            />
          )}
        </>
      )}

      {isAdmin && (
        <details className="mt-11 text-[12px] text-grey-600 [&_summary]:cursor-pointer [&_summary]:font-semibold">
          <summary>Admin tools</summary>
          <div className="mt-2.5 flex items-center gap-2 max-sm:flex-col max-sm:items-stretch">
            <span>Clear counted history from the last</span>
            <input
              className="box-border h-[30px] w-16 rounded-sm border border-grey-alpha/20 bg-default px-[7px] py-[5px] text-normal"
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
              className="min-h-[30px] cursor-pointer rounded-sm border border-grey-alpha/20 bg-panel-default px-2.5 py-[5px] text-[11px] font-semibold text-error-main disabled:cursor-default disabled:opacity-50"
              disabled={historyClearLoading}
              onClick={handleClearRecommendationHistory}
            >
              {historyClearLoading ? "Clearing…" : "Clear history"}
            </button>
          </div>
        </details>
      )}
    </SingleColumnSection>
  );
}
