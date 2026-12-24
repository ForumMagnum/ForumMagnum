import React, { MouseEvent, useState, useCallback, useRef, useEffect } from "react";
import CommentsNewForm, {
  CommentCancelCallback,
  CommentSuccessCallback } from "../comments/CommentsNewForm";
import classNames from "classnames";
import { useDialog } from "../common/withDialog";
import { getCommentsNewFormPadding } from "@/lib/collections/comments/constants";
import { commentGetPageUrlFromIds } from "@/lib/collections/comments/helpers";
import { useNavigate } from "@/lib/routeUtil";
import LoginPopup from "../users/LoginPopup";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { getClassName } from '@/lib/jssStyles';
import type { CommentSubmitStyles } from '@/components/comments/CommentForm';
import type { EditorFormComponentStyles } from '@/components/editor/EditorFormComponent';
import type { EditorTypeSelectStyles } from '@/components/editor/EditorTypeSelect';
import type { LocalStorageCheckStyles } from '@/components/editor/LocalStorageCheck';

const commentEditorHeightClass = getClassName<EditorFormComponentStyles>("EditorFormComponent", "commentEditorHeight");

const COLLAPSED_HEIGHT = 40;

const styles = defineStyles("QuickTakesEntry", (theme: ThemeType) => ({
  root: {
    background: theme.palette.panelBackground.bannerAdTranslucentStrong,
    border: "none",
    borderRadius: theme.borderRadius.quickTakesEntry,
    fontFamily: theme.palette.fonts.sansSerifStack,
  },
  commentEditor: {
    "& .ck-placeholder": {
      "&::before": {
        fontFamily: theme.palette.fonts.sansSerifStack,
        fontSize: 14,
        fontWeight: 500,
      },
    },
  },
  collapsed: {
    height: COLLAPSED_HEIGHT + (2 * getCommentsNewFormPadding(theme)),
    overflow: "hidden",
  },
  commentForm: {
    '& .form-input': {
      margin: 0,
      minHeight: 30,
    },
    '--lexical-comment-min-height': `${COLLAPSED_HEIGHT}px`,
    '& .ck.ck-editor__editable_inline': {
      border: "none !important",
    },
    '& [contenteditable="true"]': {
      border: "none",
    },
    [`& .${getClassName<EditorTypeSelectStyles>("EditorTypeSelect", "select")}`]: {
      display: 'none',
    },
  },
  commentFormCollapsed: {
    '& .form-input': {
      height: COLLAPSED_HEIGHT,
      overflow: 'hidden',
      borderRadius: theme.borderRadius.quickTakesEntry,
    },
    [`& .${commentEditorHeightClass}`]: {
      minHeight: 'unset'
    },
    [`& .${commentEditorHeightClass} .ck.ck-content`]: {
      minHeight: 'unset'
    },
    '--lexical-comment-min-height': `${COLLAPSED_HEIGHT}px`,
    '--lexical-comment-placeholder-top': '25%',
    '--lexical-comment-placeholder-transform': 'translateY(-50%)',
    [`& .${commentEditorHeightClass} [contenteditable="true"]`]: {
      minHeight: COLLAPSED_HEIGHT,
      maxHeight: COLLAPSED_HEIGHT,
      overflow: 'hidden',
    },
    [`& .${getClassName<LocalStorageCheckStyles>("LocalStorageCheck", "root")}`]: {
      display: 'none',
    },
    '& .ck .ck-placeholder': {
      position: 'unset'
    },
    [`& .${getClassName<CommentSubmitStyles>("CommentSubmit", "submit")}`]: {
      display: 'none'
    }
  },
  userNotApprovedMessage: {
    background: 'none',
    border: 'none',
    padding: '10px 10px 0 10px',
    fontSize: 14,
    color: theme.palette.grey[600],
    fontStyle: 'italic',
  },
}));

// TODO: decide on copy for LW
const placeholder = "Share exploratory, draft-stage, rough thoughts...";

const QuickTakesEntry = ({currentUser, defaultExpanded = false, defaultFocus = false, submitButtonAtBottom = false, className, successCallback, cancelCallback}: {
  currentUser: UsersCurrent | null,
  defaultExpanded?: boolean,
  defaultFocus?: boolean,
  submitButtonAtBottom?: boolean,
  className?: string,
  successCallback?: CommentSuccessCallback,
  cancelCallback?: CommentCancelCallback,
}) => {
  const classes = useStyles(styles);
  const ref = useRef<HTMLDivElement>(null);
  const { openDialog } = useDialog();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(defaultExpanded);

  const onCancel = useCallback(async (ev?: MouseEvent) => {
    ev?.preventDefault();
    setExpanded(false);
    void cancelCallback?.();
  }, [cancelCallback]);

  // Desired behaviour here:
  // 1. Always expand on focus
  // 2. If the focus was triggered by a click and the user is logged out, show the login popup
  //
  // (2) requires tracking `isUnexpandedClickRef`, as the mouseup for the click will occur after the element has expanded
  const isUnexpandedClickRef = useRef(false);
  const onFocus = useCallback(() => {
    if (!expanded) {
      setExpanded(true);
      isUnexpandedClickRef.current = true;
    }
  }, [setExpanded, expanded]);

  const handleLoggedOut = useCallback(() => {
    if (currentUser || (expanded && !isUnexpandedClickRef.current)) return;

    isUnexpandedClickRef.current = false;

    openDialog({
      name: "LoginPopup",
      contents: ({onClose}) => <LoginPopup onClose={onClose} />
    });
  }, [currentUser, openDialog, expanded]);

  const handleSuccess = useCallback(async (comment: CommentsListWithFeedExcerpt) => {
    await successCallback?.(comment);
    navigate(comment.draft
      ? '/drafts#quick-take-drafts'
      : commentGetPageUrlFromIds({
          postId: comment.postId,
          commentId: comment._id,
        }));
  }, [navigate, successCallback]);

  useEffect(() => {
    setTimeout(() => {
      if (defaultFocus && ref.current) {
        const editor = ref.current.querySelector("[contenteditable=\"true\"]");
        (editor as HTMLDivElement | null)?.focus?.();
      }
    }, 0);
    // This should only ever run on the first render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // is true when user is logged out or has not been reviewed yet, i.e. has made no contributions yet
  const showNewUserMessage = !currentUser?.reviewedByUserId;
  return <div className={classNames(classes.root, className)} ref={ref}>
    {/* TODO: Write a better message for new users */}
    {expanded && showNewUserMessage && <div className={classes.userNotApprovedMessage}>Quick Takes is an excellent place for your first contribution!</div>}
    <div
      className={classNames(classes.commentEditor, {[classes.collapsed]: !expanded})}
      onFocus={onFocus}
      onClick={handleLoggedOut}
    >
      <CommentsNewForm
        key={currentUser?._id ?? "logged-out"}
        interactionType='reply'
        prefilledProps={{
          shortform: true,
          shortformFrontpage: true,
          relevantTagIds: [],
        }}
        enableGuidelines={false}
        className={classNames(classes.commentForm, {
          [classes.commentFormCollapsed]: !expanded,
        })}
        cancelCallback={onCancel}
        successCallback={handleSuccess}
        overrideHintText={placeholder}
        quickTakesSubmitButtonAtBottom={submitButtonAtBottom}
      />
    </div>
  </div>
}

export default QuickTakesEntry;


