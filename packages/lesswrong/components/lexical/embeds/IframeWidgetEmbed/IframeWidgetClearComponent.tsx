"use client";
import React, { useCallback } from 'react';
import { $getNodeByKey, type NodeKey } from 'lexical';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import ForumIcon from '@/components/common/ForumIcon';

const styles = defineStyles('IframeWidgetClearComponent', (theme: ThemeType) => ({
  root: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    margin: '4px 0',
    color: theme.palette.grey[500],
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: 12,
    lineHeight: '16px',
    userSelect: 'none',
    '&::before, &::after': {
      content: '""',
      flex: 1,
      borderTop: `1px dashed ${theme.palette.grey[400]}`,
    },
  },
  removeButton: {
    display: 'flex',
    padding: 0,
    border: 'none',
    background: 'transparent',
    color: 'inherit',
    cursor: 'pointer',
    '&:hover': {
      color: theme.palette.grey[800],
    },
  },
  removeIcon: {
    width: 14,
    height: 14,
  },
}));

export default function IframeWidgetClearComponent({ nodeKey }: { nodeKey: NodeKey }) {
  const classes = useStyles(styles);
  const [editor] = useLexicalComposerContext();
  const isEditable = useLexicalEditable();

  const remove = useCallback(() => {
    editor.update(() => {
      $getNodeByKey(nodeKey)?.remove();
    });
  }, [editor, nodeKey]);

  return (
    <div className={classes.root}>
      <span>Text below starts under the widget</span>
      {isEditable && (
        <button type="button" className={classes.removeButton} onClick={remove} title="Remove" aria-label="Remove">
          <ForumIcon icon="Close" className={classes.removeIcon} />
        </button>
      )}
    </div>
  );
}
