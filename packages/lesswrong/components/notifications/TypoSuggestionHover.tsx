'use client';

import React, { useState } from 'react';
import classNames from 'classnames';
import { useMutation } from '@apollo/client/react';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import { useNavigate } from '@/lib/routeUtil';
import { postGetEditUrl } from '@/lib/collections/posts/helpers';
import Loading from '../vulcan-core/Loading';

const TypoSuggestionQuery = gql(`
  query TypoSuggestionHoverQuery($suggestionId: String) {
    typoSuggestion(selector: { _id: $suggestionId }) {
      result {
        ...TypoSuggestionsDefaultFragment
      }
    }
  }
`);

const AcceptTypoSuggestionMutation = gql(`
  mutation acceptTypoSuggestionFromHover($suggestionId: String!, $mode: TypoAcceptMode!) {
    acceptTypoSuggestion(suggestionId: $suggestionId, mode: $mode) {
      ...TypoSuggestionsDefaultFragment
    }
  }
`);

const RejectTypoSuggestionMutation = gql(`
  mutation rejectTypoSuggestionFromHover($suggestionId: String!) {
    rejectTypoSuggestion(suggestionId: $suggestionId) {
      ...TypoSuggestionsDefaultFragment
    }
  }
`);

const BUTTON_CLASSES = "cursor-pointer rounded-[4px] border px-3 py-1.5 [font-family:inherit] text-[13px] disabled:cursor-default disabled:opacity-60";
const SECONDARY_BUTTON_CLASSES = classNames(BUTTON_CLASSES, "border-grey-alpha/20 bg-panel-default hover:bg-panel-darken02");

type ResolveAction = 'apply' | 'suggest' | 'reject';

const TypoSuggestionHover = ({notification}: {
  notification: NotificationsList,
}) => {
  const navigate = useNavigate();
  const suggestionId = notification.documentId ?? undefined;
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, loading, refetch } = useQuery(TypoSuggestionQuery, {
    variables: { suggestionId },
    skip: !suggestionId,
  });

  const [accept] = useMutation(AcceptTypoSuggestionMutation);
  const [reject] = useMutation(RejectTypoSuggestionMutation);
  const [pending, setPending] = useState(false);

  if (loading) return <div className="max-w-[480px] p-4 type-body2 type-content-numerals"><Loading /></div>;
  const suggestion = data?.typoSuggestion?.result;
  if (!suggestion) return <div className="max-w-[480px] p-4 type-body2 type-content-numerals">This typo suggestion is no longer available.</div>;

  const isPosts = suggestion.collectionName === 'Posts';
  const isResolved = suggestion.status !== 'pending';
  const reactorName = suggestion.reactor?.displayName ?? 'A reader';
  // Diff display is in markdown coordinates (so the narrowed quote/replacement
  // align with the LLM's identified span). Fall back to the reactor's
  // rendered-form quote only if there's no LLM canonical (shouldn't happen
  // post-evaluation for fix_typo verdicts).
  const fullQuote = suggestion.llmCanonicalQuote ?? suggestion.quote ?? '';
  const fullReplacement = suggestion.proposedReplacement ?? '';
  const narrowedQuote = suggestion.narrowedQuote ?? fullQuote;
  const narrowedReplacement = suggestion.narrowedReplacement ?? fullReplacement;
  // When narrowing produces a strict sub-span of `fullQuote`, render the
  // unchanged context inline around the diff. Otherwise fall back to the
  // arrow form (so `old` and `new` don't render adjacent with no separator).
  const narrowedStart = narrowedQuote ? fullQuote.indexOf(narrowedQuote) : -1;
  const isStrictSubSpan = narrowedStart >= 0 && narrowedQuote !== fullQuote;
  const contextPrefix = isStrictSubSpan ? fullQuote.slice(0, narrowedStart) : '';
  const contextSuffix = isStrictSubSpan ? fullQuote.slice(narrowedStart + narrowedQuote.length) : '';

  const handleAction = async (action: ResolveAction) => {
    if (!suggestionId || pending) return;
    setActionError(null);
    setPending(true);
    // Optimistically write the resolved status to the cache so the buttons
    // disable immediately. Survives the popper unmounting on mouseleave —
    // when it remounts mid-flight the cached status reads as resolved and
    // the buttons stay disabled, blocking double-submits. On error Apollo
    // rolls the optimistic write back and the explicit refetch confirms.
    try {
      if (action === 'apply') {
        await accept({
          variables: { suggestionId, mode: 'APPLY' },
          optimisticResponse: {
            acceptTypoSuggestion: { ...suggestion, status: 'accepted' },
          },
        });
      } else if (action === 'suggest') {
        await accept({
          variables: { suggestionId, mode: 'SUGGEST' },
          optimisticResponse: {
            acceptTypoSuggestion: { ...suggestion, status: 'accepted_as_suggestion' },
          },
        });
        if (suggestion.documentId) {
          navigate(postGetEditUrl(suggestion.documentId));
        }
      } else {
        await reject({
          variables: { suggestionId },
          optimisticResponse: {
            rejectTypoSuggestion: { ...suggestion, status: 'rejected' },
          },
        });
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
      // Pull the canonical post-failure status before letting the user retry,
      // so the buttons reflect whether the action is still applicable.
      await refetch();
    } finally {
      setPending(false);
    }
  };

  const buttonsDisabled = isResolved || pending;

  return (
    <div className="max-w-[480px] p-4 type-body2 type-content-numerals">
      <div className="mb-2 text-[13px] text-dim">
        Flagged by <strong>{reactorName}</strong>
      </div>
      <div className="mx-0 my-2 rounded-[4px] bg-panel-darken02 p-2 font-mono text-[13px] leading-5 wrap-anywhere whitespace-pre-wrap">
        {isStrictSubSpan ? (
          <>
            {contextPrefix}
            {narrowedQuote && <span className="bg-diff-deleted line-through">{narrowedQuote}</span>}
            {narrowedReplacement && <span className="bg-diff-inserted">{narrowedReplacement}</span>}
            {contextSuffix}
          </>
        ) : (
          <>
            <span className="bg-diff-deleted line-through">{fullQuote}</span>
            <span className="mx-1.5 my-0 text-dim">→</span>
            <span className="bg-diff-inserted">{fullReplacement}</span>
          </>
        )}
      </div>
      {suggestion.explanation && (
        <div className="mb-3 text-[13px] text-dim italic">{suggestion.explanation}</div>
      )}
      {!isResolved && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            className={classNames(
              BUTTON_CLASSES,
              "border-primary-main bg-primary-main text-inverted-background-text hover:bg-primary-dark",
            )}
            onClick={() => handleAction('apply')}
            disabled={buttonsDisabled}
          >
            Apply
          </button>
          {isPosts && (
            <button
              type="button"
              className={SECONDARY_BUTTON_CLASSES}
              onClick={() => handleAction('suggest')}
              disabled={buttonsDisabled}
            >
              Open in editor
            </button>
          )}
          <button
            type="button"
            className={SECONDARY_BUTTON_CLASSES}
            onClick={() => handleAction('reject')}
            disabled={buttonsDisabled}
          >
            Reject
          </button>
        </div>
      )}
      {actionError && <div className="mt-3 text-[13px] text-dim">Failed: {actionError}</div>}
      {isResolved && (
        <div className="mt-3 text-[13px] text-dim">Status: {suggestion.status}</div>
      )}
    </div>
  );
};

export default TypoSuggestionHover;
