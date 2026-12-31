'use client';

import React, { useState, useCallback, useMemo } from 'react';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import { parseModeratorNotes } from './parseModeratorNotes';
import { blurEditorOnEscape } from '@/components/editor/focusLexicalEditor';
import { useCurrentTime } from '@/lib/utils/TimeProvider';
import FormatDate from '@/components/common/FormatDate';
import ModerationSectionTitle from './ModerationSectionTitle';
import ComposerSubmitButton from './ComposerSubmitButton';
import type { InboxAction } from './inboxReducer';
import { getOptimisticNotes, useAddModeratorNote } from '../useAddModeratorNote';
import { SCROLLBARS_PRETTY_CLASSES } from '@/components/common/scrollbarStyles';
import classNames from 'classnames';

const ModeratorNotes = ({
  user,
  currentUser,
  dispatch,
}: {
  user: SunshineUsersList;
  currentUser: UsersCurrent;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
}) => {
  const now = useCurrentTime();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const draft = drafts[user._id] ?? '';
  const setDraft = useCallback((text: string) => {
    setDrafts(previous => ({ ...previous, [user._id]: text }));
  }, [user._id]);

  const addModeratorNote = useAddModeratorNote();

  const entries = useMemo(() => parseModeratorNotes(user.sunshineNotes, now), [user.sunshineNotes, now]);

  const addNote = useCallback(() => {
    const noteText = draft.trim();
    if (!noteText) return;

    setDraft('');
    dispatch({ type: 'UPDATE_USER', userId: user._id, fields: { sunshineNotes: getOptimisticNotes(user.sunshineNotes, currentUser.displayName, noteText) } });
    void addModeratorNote(user._id, noteText).then((updatedUser) => {
      if (updatedUser) {
        dispatch({ type: 'UPDATE_USER', userId: user._id, fields: { sunshineNotes: updatedUser.sunshineNotes } });
      }
    });
  }, [draft, setDraft, currentUser.displayName, user._id, user.sunshineNotes, dispatch, addModeratorNote]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    // A bare Escape blurs the composer, rather than closing the whole detail view and losing the draft
    if (blurEditorOnEscape(e)) return;
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      addNote();
    }
  }, [addNote]);

  return (
    <div className="flex w-full max-w-[400px] flex-[1_0_auto] flex-col gap-1">
      <ModerationSectionTitle>Moderator Notes</ModerationSectionTitle>
      <div className="rounded-[4px] border border-grey-alpha/10 bg-paper p-2 [&_textarea:not([aria-hidden])]:max-h-[150px] [&_textarea:not([aria-hidden])]:scrollbar-none [&_textarea:not([aria-hidden])]:[&::-webkit-scrollbar]:hidden" onKeyDown={handleKeyDown}>
        <Input
          value={draft}
          fullWidth
          onChange={(e) => setDraft(e.target.value)}
          disableUnderline
          placeholder="Add a note for other moderators"
          multiline
        />
      </div>
      <div className="self-end">
        <ComposerSubmitButton label="Add note" disabled={!draft.trim()} onClick={addNote} />
      </div>
      {entries.length > 0 && <div
        // Fills the column's spare height. When there is none, it shrinks to the smaller of its contents and
        // its 150px `height`: that is a flex item's automatic minimum size, which a scroll container (the inner
        // grid) wouldn't have.
        className="flex h-[150px] flex-[1_0_0] flex-col"
      >
        <div className={classNames(
          SCROLLBARS_PRETTY_CLASSES,
          "grid min-h-0 flex-auto grid-cols-[1fr_minmax(0,max-content)_minmax(0,max-content)] content-start items-baseline gap-2 overflow-y-auto",
        )}>
          {entries.map((entry, index) => (
            <React.Fragment key={index}>
              <div className="text-[13px] leading-[1.2] whitespace-pre-wrap text-grey-800">{entry.body}</div>
              <div className="max-w-20 text-right text-[10px] leading-[1.4] text-grey-900">{entry.author}</div>
              {/* Entries with no recognizable date still need to occupy the column, to keep the grid aligned */}
              <div className="text-right text-[10px] leading-[1.4] text-grey-500">
                {entry.date ? <FormatDate date={entry.date} /> : entry.timestamp}
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>}
    </div>
  );
};

export default ModeratorNotes;
