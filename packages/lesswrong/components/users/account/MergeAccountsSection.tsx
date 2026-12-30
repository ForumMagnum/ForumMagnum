"use client";
import React, { useCallback, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import { useDebouncedCallback } from '@/components/hooks/useDebouncedCallback';
import { useMessages } from '@/components/common/withMessages';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { getUserEmail } from '@/lib/collections/users/helpers';
import ForumIcon from '@/components/common/ForumIcon';
import classNames from 'classnames';
import range from 'lodash/range';

const usersSearchForMergeQuery = gql(`
  query UsersSearchForMerge($query: String!) {
    UsersSearchForMerge(query: $query) {
      ...UsersMergeSearchResult
    }
  }
`);

const mergeAccountsMutation = gql(`
  mutation MergeAccounts($sourceUserId: String!, $targetUserId: String!, $dryRun: Boolean!) {
    MergeAccounts(sourceUserId: $sourceUserId, targetUserId: $targetUserId, dryRun: $dryRun) {
      completed
      success
      failures {
        stage
        message
        collectionName
        documentId
      }
    }
  }
`);

/**
 * The server runs each MergeAccounts call with a ~60s time budget and returns
 * `completed: false` if the merge didn't finish, in which case calling the
 * mutation again resumes it. This caps how many passes we're willing to make
 * before giving up (the merge stays resumable — clicking Merge again picks up
 * where it left off).
 */
const MAX_MERGE_PASSES = 60;

const COMPARISON_CLASSES = "mt-4 flex max-w-[640px] flex-wrap items-stretch gap-3";

type MergeSearchUser = UsersMergeSearchResult;
type MergeResult = MergeAccountsMutation["MergeAccounts"];
type MergeFailure = MergeResult["failures"][number];

const formatUser = (user: MergeSearchUser) => {
  const email = getUserEmail(user);
  const parts = [
    user.username ? `@${user.username}` : null,
    user.slug ? `/${user.slug}` : null,
    email,
    user._id,
  ].filter(Boolean);
  return parts.join(' · ');
};

const formatFailure = (failure: MergeFailure) => {
  const location = [
    failure.collectionName,
    failure.documentId,
  ].filter(Boolean).join(" ");
  return location ? `${failure.stage} (${location}): ${failure.message}` : `${failure.stage}: ${failure.message}`;
};

interface AccountDetailFields {
  _id: string;
  username: string | null;
  displayName: string | null;
  slug: string | null;
  karma: number | null;
  postCount: number | null;
  commentCount: number | null;
  email: string | null;
  emails?: UsersCurrent["emails"] | null;
  createdAt: Date | string | null;
  associatedOAuthServices: string[] | null;
}

const OAUTH_SERVICE_LABELS: Record<string, string> = {
  google: "Google",
  github: "GitHub",
  facebook: "Facebook",
  linkedin: "LinkedIn",
};

const formatNumber = (value: number | null) => (value ?? 0).toLocaleString();

const formatDate = (value: Date | string | null) => {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

const AccountCard = ({ user, role }: {
  user: AccountDetailFields,
  role: "source" | "target",
}) => {
  const isTarget = role === "target";
  const services = user.associatedOAuthServices ?? [];
  const rows: Array<[string, React.ReactNode]> = [
    ["Display name", user.displayName ?? "—"],
    ["Username", user.username ? `@${user.username}` : "—"],
    ["Slug", user.slug ? `/${user.slug}` : "—"],
    ["Email", getUserEmail(user) ?? "—"],
    ["ID", user._id],
    ["Created", formatDate(user.createdAt)],
    ["Karma", formatNumber(user.karma)],
    ["Posts", formatNumber(user.postCount)],
    ["Comments", formatNumber(user.commentCount)],
    ["Services", services.length > 0
      ? (
        <span className="inline-flex flex-wrap gap-1">
          {services.map((service) => (
            <span key={service} className="inline-block rounded-[10px] border border-grey-alpha/25 bg-grey-alpha/12 px-[7px] py-px text-[11px] font-semibold text-primary-main">
              {OAUTH_SERVICE_LABELS[service] ?? service}
            </span>
          ))}
        </span>
      )
      : "—"],
  ];
  return (
    <div className={classNames(
      "min-w-60 flex-[1_1_240px] rounded-[8px] border px-4 py-3.5 shadow-[0_1px_4px_--alpha(var(--lw-color-grey-alpha)/5%)]",
      isTarget ? "border-grey-alpha/40 bg-grey-alpha/4" : "border-grey-alpha/18 bg-panel-default",
    )}>
      <div className={classNames(
        "mb-2 text-[11px] font-bold tracking-[0.06em] uppercase",
        isTarget ? "text-primary-main" : "text-error-main",
      )}>
        {isTarget ? "Target — kept" : "Source — deleted"}
      </div>
      <div className="flex flex-col gap-1.5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline text-[13px] leading-[1.4]">
            <span className="flex-[0_0_92px] font-medium text-grey-500">{label}</span>
            <span className="flex-1 font-semibold break-all text-grey-800">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const MergeAccountsSection = ({ targetUser }: {
  targetUser: AccountDetailFields,
}) => {
  const { flash } = useMessages();
  const [searchText, setSearchText] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedSource, setSelectedSource] = useState<MergeSearchUser | null>(null);
  const [activeAction, setActiveAction] = useState<"dryRun" | "merge" | null>(null);
  const [mergePass, setMergePass] = useState(1);
  const [lastResult, setLastResult] = useState<MergeResult | null>(null);
  const [mutate] = useMutation(mergeAccountsMutation);
  const loading = activeAction !== null;

  const updateDebouncedQuery = useDebouncedCallback(setDebouncedQuery, {
    rateLimitMs: 300,
    callOnLeadingEdge: false,
    onUnmount: "cancelPending",
    allowExplicitCallAfterUnmount: false,
  });

  const trimmedSearch = debouncedQuery.trim();
  const { data, loading: searchLoading } = useQuery(usersSearchForMergeQuery, {
    variables: { query: trimmedSearch },
    skip: trimmedSearch.length < 2,
  });
  const results = (data?.UsersSearchForMerge ?? []).filter((user) => user._id !== targetUser._id);

  const runMerge = useCallback(async (dryRun: boolean) => {
    if (!selectedSource || loading) return;
    const sourceLabel = `${selectedSource.displayName} (${selectedSource._id})`;
    const targetLabel = `${targetUser.displayName} (${targetUser._id})`;
    if (!dryRun && !window.confirm(
      `Merge the SOURCE account\n  ${sourceLabel}\ninto the TARGET account\n  ${targetLabel}?\n\n` +
      `All of the source account's content (posts, comments, votes, karma, etc.) will be transferred to the target account, ` +
      `the target account's username "${targetUser.username ?? targetUser.displayName}" will be preserved, and the source account will be marked as deleted. ` +
      `This cannot be easily undone. Continue?`
    )) {
      return;
    }
    setActiveAction(dryRun ? "dryRun" : "merge");
    setMergePass(1);
    setLastResult(null);
    try {
      // A large merge doesn't fit in one serverless request, so the server
      // works with a time budget and tells us (via `completed`) whether to
      // call again to resume. Dry runs always complete on the first pass.
      const mergePassNumbers = range(1, MAX_MERGE_PASSES + 1);
      for (const mergePassNumber of mergePassNumbers) {
        setMergePass(mergePassNumber);
        const { data } = await mutate({ variables: { sourceUserId: selectedSource._id, targetUserId: targetUser._id, dryRun } });
        const result = data?.MergeAccounts;
        if (!result) {
          throw new Error("Merge did not return a result");
        }
        setLastResult(result);
        if (result.completed) {
          flash({ messageString: result.success
            ? (dryRun ? "Dry run completed successfully." : "Accounts merged successfully.")
            : `${dryRun ? "Dry run" : "Merge"} finished with ${result.failures.length} failure${result.failures.length === 1 ? "" : "s"}.` });
          if (!dryRun && result.success) {
            setSelectedSource(null);
            setSearchText('');
            setDebouncedQuery('');
          }
          return;
        }
      }
      flash({ messageString: `Merge still incomplete after ${MAX_MERGE_PASSES} passes. Click Merge again to continue it.` });
    } catch (e) {
      flash({ messageString: e instanceof Error ? e.message : "Failed to merge accounts" });
    } finally {
      setActiveAction(null);
    }
  }, [mutate, selectedSource, targetUser, flash, loading]);

  return (
    <div className="px-0 py-3">
      <div className="mb-3 max-w-[560px] text-[13px] leading-[1.5] text-grey-600">
        Merge another (source) account into this one. The source account's content and karma are transferred
        to this account, and the source account is marked deleted.
      </div>

      {!selectedSource && (
        <div className={COMPARISON_CLASSES}>
          <AccountCard user={targetUser} role="target" />
        </div>
      )}

      <input
        type="text"
        className="w-full max-w-[420px] rounded-[6px] border border-grey-alpha/25 px-3 py-2 font-sans text-[14px] transition-[border-color,box-shadow] duration-150 placeholder:text-grey-500 focus:border-primary-main focus:shadow-[0_0_0_3px_--alpha(var(--lw-color-grey-alpha)/12%)] focus:outline-none"
        placeholder="Search source account by email, username, slug, display name, or id"
        value={searchText}
        onChange={(e) => {
          setSearchText(e.target.value);
          updateDebouncedQuery(e.target.value);
        }}
        disabled={loading}
      />

      {trimmedSearch.length >= 2 && (
        <div className="mt-2 max-w-[420px] overflow-hidden rounded-[6px] border border-grey-alpha/15 shadow-[0_1px_3px_--alpha(var(--lw-color-grey-alpha)/6%)]">
          {results.length === 0 ? (
            <div className="px-3 py-2 text-[13px] text-grey-600">{searchLoading ? "Searching..." : "No matching users"}</div>
          ) : results.map((user) => (
            <div
              key={user._id}
              className={classNames(
                "cursor-pointer border-b border-grey-alpha/8 px-3 py-2 transition-[background-color] duration-100 last:border-b-0",
                selectedSource?._id === user._id ? "bg-grey-alpha/8" : "hover:bg-grey-alpha/4",
              )}
              onClick={() => !loading && setSelectedSource(user)}
            >
              <div className="text-[14px] font-semibold text-grey-900">{user.displayName}</div>
              <div className="mt-px text-[12px] text-grey-600">{formatUser(user)}</div>
            </div>
          ))}
        </div>
      )}

      {selectedSource && (
        <>
          <div className={COMPARISON_CLASSES}>
            <AccountCard user={selectedSource} role="source" />
            <div className="flex flex-none items-center justify-center self-center text-[22px] text-grey-500">
              <ForumIcon icon="ArrowRight" />
            </div>
            <AccountCard user={targetUser} role="target" />
          </div>
          <div className="mt-3.5 max-w-[640px] text-[13px] leading-[1.5] text-error-main">
            This will merge <strong>{selectedSource.displayName}</strong> (source) into{' '}
            <strong>{targetUser.displayName}</strong> (target, kept). The source account will be deleted after all merge steps succeed.
          </div>
          {activeAction && (
            <div className="mt-2.5 text-[13px] text-grey-600">
              {activeAction === "dryRun"
                ? "Dry run in progress..."
                : `Merge in progress${mergePass > 1 ? ` (pass ${mergePass})` : ""}. Keep this tab open until it finishes; if it gets interrupted, clicking Merge again resumes it.`}
            </div>
          )}
          {lastResult && lastResult.failures.length > 0 && (
            <div className="mt-2.5 text-[13px] text-error-main">
              {lastResult.failures.map((failure, i) => (
                <div key={`${failure.stage}-${failure.collectionName ?? ""}-${failure.documentId ?? ""}-${i}`} className="mt-1">
                  {formatFailure(failure)}
                </div>
              ))}
            </div>
          )}
          <div className="mt-4 flex gap-2">
            <Button
              variant="outlined"
              className="normal-case"
              onClick={() => runMerge(true)}
              disabled={loading}
            >
              {activeAction === "dryRun" ? "Dry run in progress..." : "Dry run"}
            </Button>
            <Button
              variant="outlined"
              className="border-error-main text-error-main normal-case"
              onClick={() => runMerge(false)}
              disabled={loading}
            >
              {activeAction === "merge" ? "Merge in progress..." : "Merge into this account"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

export default MergeAccountsSection;
