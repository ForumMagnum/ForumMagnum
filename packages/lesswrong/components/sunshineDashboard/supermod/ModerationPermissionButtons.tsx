'use client';

import React from 'react';
import classNames from 'classnames';
import KeystrokeDisplay from './KeystrokeDisplay';
import type { InboxAction } from './inboxReducer';
import { useUserContentPermissions } from './useUserContentPermissions';
import type { ContentPermissionField } from './helpers';
import { MODERATOR_ACTION_HIGHLIGHT_CLASSES } from './ModerationActionButton';
import type { HighlightableModeratorAction, HighlightedModeratorActions } from './highlightRules';

interface ContentPermissionButtonSpec {
  field: ContentPermissionField;
  label: string;
  keystroke: string;
  onClick: () => void;
  highlightKey?: HighlightableModeratorAction;
}

const ModerationPermissionButtons = ({
  user,
  dispatch,
  highlightedActions,
  collapsed=false,
}: {
  user: SunshineUsersList;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
  highlightedActions: HighlightedModeratorActions;
  collapsed?: boolean;
}) => {
  const {
    toggleDisablePosting,
    toggleDisableCommenting,
    toggleDisableMessaging,
    toggleDisableVoting,
  } = useUserContentPermissions(user, dispatch);

  const permissionButtons: ContentPermissionButtonSpec[] = [
    { field: 'postingDisabled', label: 'Post', keystroke: 'D', onClick: toggleDisablePosting },
    { field: 'allCommentingDisabled', label: 'Comment', keystroke: 'C', onClick: toggleDisableCommenting },
    { field: 'conversationsDisabled', label: 'Message', keystroke: 'M', onClick: toggleDisableMessaging, highlightKey: 'disableMessages' },
    { field: 'votingDisabled', label: 'Vote', keystroke: 'V', onClick: () => toggleDisableVoting() },
  ];

  // Collapsed, show only suggested or currently-disabled permissions
  const visibleButtons = collapsed
    ? permissionButtons.filter(({field, highlightKey}) => !!user[field] || (highlightKey && highlightedActions.has(highlightKey)))
    : permissionButtons;

  const renderedButtons = visibleButtons.map(({field, label, keystroke, onClick, highlightKey}) => {
    const permissionDisabled = !!user[field];
    const highlightStyle = highlightKey && !collapsed ? highlightedActions.get(highlightKey) : null;

    return (
      <div
        key={field}
        className={classNames(
          "flex cursor-pointer items-center justify-start gap-2 text-[12px] transition-all duration-150",
          collapsed ? "border-none py-0.5" : "rounded-[4px] border py-1 pr-2 pl-1",
          permissionDisabled
            ? "border-error-main bg-error-light text-error-contrast-text hover:bg-error-main"
            : classNames(
              "hover:bg-grey-50",
              !collapsed && "bg-paper",
              (!highlightStyle || highlightStyle === 'subtleOutline') && "border-grey-300 hover:border-grey-400",
            ),
          highlightStyle && MODERATOR_ACTION_HIGHLIGHT_CLASSES[highlightStyle],
        )}
        onClick={onClick}
      >
        <KeystrokeDisplay keystroke={keystroke} activeContext={permissionDisabled} />
        <span className="grow">{label}</span>
      </div>
    );
  });

  if (collapsed) {
    return <>{renderedButtons}</>;
  }

  return <div className="flex gap-1">{renderedButtons}</div>;
};

export default ModerationPermissionButtons;
