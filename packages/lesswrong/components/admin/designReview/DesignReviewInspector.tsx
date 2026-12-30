'use client';

import React, { useState, useCallback } from 'react';
import { useQuery } from '@/lib/crud/useQuery';
import { useMutation } from '@apollo/client/react';
import { useCurrentUser } from '../../common/withUser';
import { userIsAdmin } from '@/lib/vulcan-users/permissions';
import ErrorAccessDenied from '../../common/ErrorAccessDenied';
import { wrapBodyInSrcdoc } from '../../common/SandboxedHomePageSrcdoc';
import { adminHomePageDesignsQuery, setHomePageDesignVerifiedMutation, updateCommentDeletedMutation } from './designReviewQueries';
import { MARKETPLACE_POST_ID } from '@/lib/collections/homePageDesigns/constants';
import { Link } from '@/lib/reactRouterWrapper';
import classNames from 'classnames';
import type { AdminHomePageDesignsQuery } from '@/lib/generated/gql-codegen/graphql';

type Design = AdminHomePageDesignsQuery['adminHomePageDesigns'][number];

type FilterTab = 'needsReview' | 'failed' | 'verified' | 'all';

function matchesFilter(design: Design, filter: FilterTab): boolean {
  switch (filter) {
    case 'needsReview':
      return design.autoReviewPassed === true && !design.verified;
    case 'failed':
      return design.autoReviewPassed === false;
    case 'verified':
      return design.verified;
    case 'all':
      return true;
  }
}

function getStatusIcon(design: Design): string {
  if (design.verified) return '\u2705';
  if (design.autoReviewPassed === false) return '\u274c';
  if (design.autoReviewPassed === true) return '\u23f3';
  return '\u2022';
}

const EMPTY_MAIN_CLASSES = "flex flex-1 items-center justify-center text-[14px] text-grey-alpha/40";
const PILL_CLASSES = "rounded-[10px] px-2 py-0.5 text-[11px] font-semibold text-grey-0";
const CONTENT_TAB_CLASSES = "cursor-pointer border-t-0 border-r-0 border-b-2 border-l-0 bg-transparent px-4 py-2 font-sans text-[12px] font-medium hover:text-normal";
const ACTION_BUTTON_CLASSES = "cursor-pointer rounded-[4px] border-none px-4 py-1.5 font-sans text-[12px] font-semibold text-grey-0";

const DesignReviewInspector = () => {
  const currentUser = useCurrentUser();
  const [filter, setFilter] = useState<FilterTab>('needsReview');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [contentView, setContentView] = useState<'preview' | 'source'>('preview');
  const [rpcEnabled, setRpcEnabled] = useState(false);

  const { data, loading, refetch } = useQuery(adminHomePageDesignsQuery);
  const [designMutate] = useMutation(setHomePageDesignVerifiedMutation);
  const [commentMutate] = useMutation(updateCommentDeletedMutation);

  const handleVerify = useCallback(async (designId: string, verified: boolean) => {
    await designMutate({ variables: { designId, verified } });
    void refetch();
  }, [designMutate, refetch]);

  const handleOverride = useCallback(async (design: Design) => {
    if (!confirm("Override auto-review? This will restore the design and undelete the marketplace comment.")) return;
    await designMutate({ variables: { designId: design._id, autoReviewPassed: true } });
    if (design.commentId) {
      await commentMutate({ variables: { selector: { _id: design.commentId }, data: { deleted: false } } });
    }
    void refetch();
  }, [designMutate, commentMutate, refetch]);

  if (!currentUser || !userIsAdmin(currentUser)) {
    return <ErrorAccessDenied />;
  }

  const designs = data?.adminHomePageDesigns ?? [];
  const filtered = designs.filter(d => matchesFilter(d, filter));
  const selected = selectedId ? designs.find(d => d._id === selectedId) ?? null : null;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const filterLabels: Record<FilterTab, string> = {
    needsReview: `Review (${designs.filter(d => matchesFilter(d, 'needsReview')).length})`,
    failed: `Failed (${designs.filter(d => matchesFilter(d, 'failed')).length})`,
    verified: `Verified (${designs.filter(d => matchesFilter(d, 'verified')).length})`,
    all: `All (${designs.length})`,
  };

  return (
    <div className="flex h-[calc(100vh_-_64px)]">
      <div className="flex w-80 shrink-0 flex-col overflow-hidden border-r border-grey-alpha/15">
        <div className="shrink-0 px-4 pt-4 pb-0">
          <h2 className="mx-0 mt-0 mb-3 text-[16px] font-bold">Design Review</h2>
          <div className="mb-3 flex flex-wrap gap-0.5">
            {(Object.keys(filterLabels) as FilterTab[]).map(tab => (
              <button
                key={tab}
                className={classNames(
                  "cursor-pointer rounded-[4px] border-none px-2.5 py-1 font-sans text-[11px] hover:bg-grey-alpha/8",
                  filter === tab ? "bg-grey-alpha/12 font-semibold text-normal" : "bg-transparent text-grey-alpha/60",
                )}
                onClick={() => setFilter(tab)}
              >
                {filterLabels[tab]}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading && <div className={EMPTY_MAIN_CLASSES}>Loading...</div>}
          {filtered.map(design => (
            <div
              key={design._id}
              className={classNames(
                "flex cursor-pointer items-center gap-2 border-b border-grey-alpha/8 px-4 py-2.5 hover:bg-grey-alpha/4",
                selectedId === design._id && "bg-grey-alpha/8",
              )}
              onClick={() => { setSelectedId(design._id); setContentView('preview'); }}
            >
              <span className="shrink-0 text-[14px]">{getStatusIcon(design)}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium">{design.title}</div>
                <div className="truncate text-[11px] text-grey-alpha/50">{design.ownerDisplayName}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden">
        {!selected ? (
          <div className={EMPTY_MAIN_CLASSES}>Select a design to inspect</div>
        ) : (
          <>
            <div className="shrink-0 border-b border-grey-alpha/12 p-4">
              <h2 className="m-0 text-[18px] font-bold">{selected.title}</h2>
              <div className="mt-1 text-[12px] text-grey-alpha/60">
                by <Link to={`/users/${selected.ownerSlug}`} className="text-primary-main no-underline hover:underline">{selected.ownerDisplayName}</Link>
                {' · '}{new Date(selected.createdAt).toLocaleDateString()}
                {' · '}{selected.source}
                {selected.modelName && ` · ${selected.modelName}`}
                {' · '}<code>{selected.publicId}</code>
              </div>
              <div className="mt-2 flex gap-1.5">
                <span className={classNames(
                  PILL_CLASSES,
                  selected.autoReviewPassed === null && "bg-grey-alpha/40",
                  selected.autoReviewPassed !== null && (selected.autoReviewPassed ? "bg-primary-main" : "bg-error-main"),
                )}>
                  {selected.autoReviewPassed === null ? 'Pending' : selected.autoReviewPassed ? 'Auto-Review Passed' : 'Auto-Review Failed'}
                </span>
                {selected.verified && (
                  <span className={classNames(PILL_CLASSES, "bg-[light-dark(#5caab7,#3a7883)]")}>Verified</span>
                )}
              </div>
              {selected.autoReviewPassed === false && selected.autoReviewMessage && (
                <div className="mt-2 rounded-[4px] bg-grey-alpha/5 px-3 py-2 text-[12px] whitespace-pre-wrap text-grey-alpha/70">{selected.autoReviewMessage}</div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-0 border-b border-grey-alpha/12">
              <button
                className={classNames(
                  CONTENT_TAB_CLASSES,
                  contentView === 'preview' ? "border-b-primary-main text-normal" : "border-transparent text-grey-alpha/50",
                )}
                onClick={() => setContentView('preview')}
              >
                Preview
              </button>
              <button
                className={classNames(
                  CONTENT_TAB_CLASSES,
                  contentView === 'source' ? "border-b-primary-main text-normal" : "border-transparent text-grey-alpha/50",
                )}
                onClick={() => setContentView('source')}
              >
                Source
              </button>
              <div className="flex-1" />
              <label className="mr-4 flex cursor-pointer items-center gap-2 select-none">
                <span className="text-[12px] font-medium text-normal">Enable RPC</span>
                <input
                  type="checkbox"
                  className="pointer-events-none absolute opacity-0"
                  checked={rpcEnabled}
                  onChange={(event) => setRpcEnabled(event.target.checked)}
                />
                <span
                  className={classNames(
                    "relative h-5 w-9 rounded-full transition-[background-color] duration-150 after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-panel-default after:shadow-[0_1px_3px_--alpha(var(--lw-color-grey-alpha)/25%)] after:transition-transform after:duration-150",
                    rpcEnabled ? "bg-primary-main after:translate-x-4" : "bg-grey-alpha/25",
                  )}
                  aria-hidden
                />
              </label>
            </div>

            <div className="flex flex-1 flex-col overflow-hidden">
              {contentView === 'preview' ? (
                <iframe
                  key={`${selected._id}-${rpcEnabled ? 'rpc' : 'no-rpc'}`}
                  className="w-full flex-1 border-none"
                  srcDoc={wrapBodyInSrcdoc(selected.html, { origin, omitRpcBridge: !rpcEnabled })}
                  sandbox="allow-scripts"
                />
              ) : (
                <div className="flex-1 overflow-auto p-4">
                  <pre className="m-0 font-[family-name:monospace] text-[12px] leading-[1.5] wrap-anywhere whitespace-pre-wrap">{selected.html}</pre>
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2 border-t border-grey-alpha/12 p-3">
              {!selected.verified ? (
                <button
                  className={classNames(ACTION_BUTTON_CLASSES, "bg-primary-main hover:bg-primary-dark")}
                  onClick={() => handleVerify(selected._id, true)}
                >
                  Verify
                </button>
              ) : (
                <button
                  className={classNames(ACTION_BUTTON_CLASSES, "bg-warning-main hover:bg-error-dark")}
                  onClick={() => handleVerify(selected._id, false)}
                >
                  Unverify
                </button>
              )}
              {selected.autoReviewPassed === false && (
                <button
                  className={classNames(ACTION_BUTTON_CLASSES, "bg-warning-main hover:bg-error-dark")}
                  onClick={() => handleOverride(selected)}
                >
                  Override &amp; Restore
                </button>
              )}
              <div className="flex-1" />
              {selected.commentId && (
                <Link to={`/posts/${MARKETPLACE_POST_ID}#${selected.commentId}`} className="text-[12px] text-primary-main no-underline hover:underline" target="_blank" rel="noopener noreferrer">
                  View marketplace comment
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DesignReviewInspector;
