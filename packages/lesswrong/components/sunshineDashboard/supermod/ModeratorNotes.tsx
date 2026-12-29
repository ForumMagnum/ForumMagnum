'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import { parseModeratorNotes } from './parseModeratorNotes';
import { blurEditorOnEscape } from '@/components/editor/focusLexicalEditor';
import { useCurrentTime } from '@/lib/utils/TimeProvider';
import FormatDate from '@/components/common/FormatDate';
import ModerationSectionTitle from './ModerationSectionTitle';
import ComposerSubmitButton from './ComposerSubmitButton';
import type { InboxAction } from './inboxReducer';
import { getOptimisticNotes, useAddModeratorNote } from '../useAddModeratorNote';
import { scrollbarStyles } from '@/components/common/scrollbarStyles';
import classNames from 'classnames';

const styles = defineStyles('ModeratorNotes', (theme: ThemeType) => ({
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    maxWidth: 400,
    width: '100%',
    flex: '1 0 auto',
  },
  composer: {
    border: theme.palette.border.faint,
    borderRadius: 4,
    padding: 8,
    backgroundColor: theme.palette.background.paper,
    '& textarea:not([aria-hidden])': {
      maxHeight: 150,
      scrollbarWidth: 'none',
      '-ms-overflow-style': 'none',
      '&::-webkit-scrollbar': {
        display: 'none',
      },
    },
  },
  submitButton: {
    alignSelf: 'flex-end',
  },
  // Fills the column's spare height. When there is none, it shrinks to the smaller of its contents and
  // its 150px `height`: that is a flex item's automatic minimum size, which a scroll container (the inner
  // grid) wouldn't have.
  entriesContainer: {
    display: 'flex',
    flexDirection: 'column',
    height: 150,
    flex: '1 0 0',
  },
  entries: {
    flex: '1 1 auto',
    minHeight: 0,
    display: 'grid',
    gridTemplateColumns: '1fr minmax(0, max-content) minmax(0, max-content)',
    alignItems: 'baseline',
    columnGap: 8,
    rowGap: 8,
    alignContent: 'start',
    overflowY: 'auto',
  },
  entryDate: {
    fontSize: 10,
    lineHeight: 1.4,
    color: theme.palette.grey[500],
    textAlign: 'right',
  },
  entryAuthor: {
    fontSize: 10,
    lineHeight: 1.4,
    color: theme.palette.grey[900],
    maxWidth: 80,
    textAlign: 'right',
  },
  entryBody: {
    fontSize: 13,
    lineHeight: 1.2,
    color: theme.palette.grey[800],
    whiteSpace: 'pre-wrap',
  },
}));

const ModeratorNotes = ({
  user,
  currentUser,
  dispatch,
}: {
  user: SunshineUsersList;
  currentUser: UsersCurrent;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
}) => {
  const classes = useStyles(styles);
  const scrollbarClasses = useStyles(scrollbarStyles);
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
    <div className={classes.root}>
      <ModerationSectionTitle>Moderator Notes</ModerationSectionTitle>
      <div className={classes.composer} onKeyDown={handleKeyDown}>
        <Input
          value={draft}
          fullWidth
          onChange={(e) => setDraft(e.target.value)}
          disableUnderline
          placeholder="Add a note for other moderators"
          multiline
        />
      </div>
      <div className={classes.submitButton}>
        <ComposerSubmitButton label="Add note" disabled={!draft.trim()} onClick={addNote} />
      </div>
      {entries.length > 0 && <div className={classes.entriesContainer}>
        <div className={classNames(scrollbarClasses.pretty, classes.entries)}>
          {entries.map((entry, index) => (
            <React.Fragment key={index}>
              <div className={classes.entryBody}>{entry.body}</div>
              <div className={classes.entryAuthor}>{entry.author}</div>
              {/* Entries with no recognizable date still need to occupy the column, to keep the grid aligned */}
              <div className={classes.entryDate}>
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
