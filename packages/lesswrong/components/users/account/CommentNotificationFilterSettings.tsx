import React, { useCallback, useMemo, useState } from 'react';
import { useObserver } from '@/components/hooks/useObserver';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import {
  CommentNotificationFacts,
  CommentNotificationFilterParseResult,
  evaluateCommentNotificationFilter,
  parseCommentNotificationFilter,
} from '@/lib/collections/users/commentNotificationFilter';
import SettingsSaveButton from './SettingsSaveButton';
import type { EditableUser } from '@/lib/collections/users/helpers';
import type { UpdateUserSettings } from './useAutoSavedUserSettings';

const CommentNotificationFilterHistoryQuery = gql(`
  query CommentNotificationFilterSettingsHistory($userId: String!) {
    commentNotificationFilterHistory(userId: $userId) {
      commentKarma
      commenterKarma
      commenterIsFollowed
      topLevelOnMyPost
      downthreadOnMyPost
      replyToMyComment
    }
  }
`);

const SUGGESTED_FILTERS = [
  {
    name: 'Most replies',
    description: 'Comments on your posts and direct replies to you, plus anything else that gets upvoted',
    expression: 'topLevelOnMyPost or replyToMyComment or commenterIsFollowed or commentKarma >= 5',
  },
  {
    name: 'Established commenters',
    description: 'Comments on your posts and direct replies from high-karma users, plus anything that does well',
    expression: 'commenterIsFollowed or commentKarma >= 10 or ((topLevelOnMyPost or replyToMyComment) and commenterKarma >= 1000)',
  },
  {
    name: 'Well-received',
    description: 'Only replies that do well, and replies from people you follow',
    expression: 'commenterIsFollowed or commentKarma >= 15',
  },
  {
    name: 'Standouts',
    description: 'Only highly upvoted replies, and direct replies from people you follow',
    expression: 'commentKarma >= 30 or (commenterIsFollowed and replyToMyComment)',
  },
];

const FILTER_VARIABLES = [
  { name: 'commentKarma', description: "the reply's karma" },
  { name: 'commenterKarma', description: "the replier's total karma" },
  { name: 'commenterIsFollowed', description: 'you follow the replier' },
  { name: 'topLevelOnMyPost', description: 'a top-level comment on your post' },
  { name: 'downthreadOnMyPost', description: 'a reply to a comment on your post' },
  { name: 'replyToMyComment', description: 'a direct reply to your comment' },
];

function countPassing(history: CommentNotificationFacts[], parsed: CommentNotificationFilterParseResult): number | null {
  if (!parsed.valid) return null;
  return history.filter(facts => evaluateCommentNotificationFilter(parsed.expression, facts)).length;
}

const CommentNotificationFilterOption = ({ name, description, expression, count, selected, onSelect, children }: {
  name: string;
  description?: string;
  expression?: string;
  count: number | null;
  selected: boolean;
  onSelect: () => void;
  children?: React.ReactNode;
}) => {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 border-b border-grey-alpha/6 px-0 py-3 last:border-b-0">
      <input
        type="radio"
        name="commentNotificationFilter"
        className="mt-[3px] cursor-pointer accent-primary-main"
        checked={selected}
        onChange={onSelect}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-[14px] leading-[1.4] font-medium text-grey-800">{name}</span>
          {count !== null && <span className="text-[12.5px] whitespace-nowrap text-grey-600">{count} in the past week</span>}
        </div>
        {description && <div className="mt-0.5 text-[12.5px] leading-[1.45] text-grey-500">{description}</div>}
        {expression && <code className="mt-1 block type-code px-1.5 py-[3px] text-[11.5px] wrap-anywhere text-grey-600">{expression}</code>}
        {children}
      </div>
    </label>
  );
};

const CommentNotificationFilterSettings = ({ settings, updateSettings }: {
  settings: EditableUser;
  updateSettings: UpdateUserSettings;
}) => {
  const savedFilter = settings.commentNotificationFilter ?? null;
  const savedFilterIsCustom = savedFilter !== null && !SUGGESTED_FILTERS.some(f => f.expression === savedFilter);

  const [isEditingCustom, setIsEditingCustom] = useState(false);
  const [draft, setDraft] = useState(savedFilter ?? '');
  const [saving, setSaving] = useState(false);

  // Every settings tab is always mounted, so wait until this one is on screen
  const [hasBeenVisible, setHasBeenVisible] = useState(false);
  const handleBecameVisible = useCallback(() => setHasBeenVisible(true), []);
  const rootRef = useObserver<HTMLDivElement>({ onEnter: handleBecameVisible, threshold: 0, maxTriggers: 1 });

  const { data } = useQuery(CommentNotificationFilterHistoryQuery, {
    variables: { userId: settings._id },
    skip: !hasBeenVisible,
    ssr: false,
  });
  const history = data?.commentNotificationFilterHistory ?? null;

  const parsedDraft = useMemo(() => parseCommentNotificationFilter(draft), [draft]);
  const customSelected = isEditingCustom || savedFilterIsCustom;
  const draftIsUnsaved = draft.trim() !== savedFilter;

  const selectSavedFilter = (filter: string | null) => {
    setIsEditingCustom(false);
    void updateSettings({ commentNotificationFilter: filter });
  };

  const selectCustom = () => {
    setDraft(savedFilter ?? '');
    setIsEditingCustom(true);
  };

  const saveDraft = async () => {
    setSaving(true);
    await updateSettings({ commentNotificationFilter: draft.trim() });
    setSaving(false);
  };

  const countFor = (expression: string) => history && countPassing(history, parseCommentNotificationFilter(expression));
  const draftCount = history && countPassing(history, parsedDraft);

  return (
    <div ref={rootRef}>
      <CommentNotificationFilterOption
        name="All replies"
        description="No filter"
        count={history && history.length}
        selected={!customSelected && savedFilter === null}
        onSelect={() => selectSavedFilter(null)}
      />
      {SUGGESTED_FILTERS.map(filter => (
        <CommentNotificationFilterOption
          key={filter.name}
          name={filter.name}
          description={filter.description}
          expression={filter.expression}
          count={countFor(filter.expression)}
          selected={!customSelected && savedFilter === filter.expression}
          onSelect={() => selectSavedFilter(filter.expression)}
        />
      ))}
      <CommentNotificationFilterOption
        name="Custom"
        description="Write your own expression"
        count={customSelected ? draftCount : null}
        selected={customSelected}
        onSelect={selectCustom}
      >
        {customSelected && <div className="mt-2 cursor-auto">
          <textarea
            className="box-border block w-full resize-y rounded-[6px] border border-grey-alpha/15 bg-panel-default px-3 py-[9px] font-mono text-[13px] leading-[1.42] text-grey-900 focus:border-primary-main focus:outline-none"
            rows={2}
            value={draft}
            placeholder="commentKarma >= 10 or commenterIsFollowed"
            onChange={(e) => setDraft(e.target.value)}
          />
          {!parsedDraft.valid && draft.trim() !== '' && <div className="mt-1.5 text-[12.5px] text-error-main">{parsedDraft.error}</div>}
          {parsedDraft.valid && draftCount !== null && <div className="mt-1.5 text-[12.5px] text-grey-600">
            This would have sent {draftCount} of the {history?.length} notifications you could have gotten in the past week.
          </div>}
          {parsedDraft.valid && draftIsUnsaved && <div className="mt-2">
            <SettingsSaveButton saving={saving} onClick={() => void saveDraft()} />
          </div>}
          <div className="mt-2.5 text-[12.5px] leading-[1.5] text-grey-500">
            Combine these with <code className="type-code p-[3px] text-[11.5px]">and</code>, <code className="type-code p-[3px] text-[11.5px]">or</code>, <code className="type-code p-[3px] text-[11.5px]">not</code> and parentheses. Compare numbers with <code className="type-code p-[3px] text-[11.5px]">{'>= <= > < == !='}</code>.
            <ul className="mx-0 my-1 pl-[18px]">
              {FILTER_VARIABLES.map(variable => <li key={variable.name}>
                <code className="type-code p-[3px] text-[11.5px]">{variable.name}</code>: {variable.description}
              </li>)}
            </ul>
          </div>
        </div>}
      </CommentNotificationFilterOption>
    </div>
  );
};

export default CommentNotificationFilterSettings;
