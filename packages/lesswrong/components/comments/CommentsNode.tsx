import React, { useCallback, useRef, useLayoutEffect, useState } from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import withErrorBoundary from '../common/withErrorBoundary';
import { useFilteredCurrentUser } from '../common/withUser';
import { userCanSeeDeletedCommentContents } from '@/lib/collections/comments/helpers';
import { AnalyticsContext } from "../../lib/analyticsEvents"
import CommentFrame from './CommentFrame';
import SingleLineComment from "./SingleLineComment";
import CommentsItem from "./CommentsItem/CommentsItem";
import AnalyticsTracker from "../common/AnalyticsTracker";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import AnimatedExpansion from '../common/AnimatedExpansion';
import AnimatedCollapse from '../common/AnimatedCollapse';
import { useCommentPoolDispatch } from './CommentPool/CommentPoolContext';
import { commentDisplayNodesEqual, expandedDisplayState, type CommentDisplayNode } from './CommentPool/commentPoolDisplay';
import LoadedReplies from './CommentPool/LoadedReplies';
import { useCaptureCommentExpanded } from './CommentPool/useCommentPoolEffects';

const styles = defineStyles('CommentsNode', (theme: ThemeType) => ({
  parentScroll: {
    position: "absolute",
    top:0,
    left:0,
    width:8,
    height:"100%",
    cursor:"pointer",
    '&:hover': {
      backgroundColor: theme.palette.commentParentScrollerHover,
    }
  },
  children: {
    position: "relative"
  },
  gapIndicator: {
    border: theme.palette.border.commentBorder,
    backgroundColor: theme.palette.grey[100],
    marginLeft: 8,
    paddingTop: 8,
  },
}))

/** Options for how a pool's top-level comments are displayed, which don't apply to the replies to them */
export interface RootCommentDisplayProps {
  /** Shown above the replies */
  showExtraChildrenButton?: React.ReactNode,
  hoverPreview?: boolean,
  showPinnedOnProfile?: boolean,
  className?: string,
}

interface CommentsNodeProps extends RootCommentDisplayProps {
  node: CommentDisplayNode,
}

/**
 * CommentsNode: A node in a comment tree, passes through to CommentsItems to handle rendering a specific comment,
 * recurses to handle reply comments in the tree. The state of the comment, such as whether it's expanded, belongs
 * to the comment pool that it's in; to show a comment, use a `CommentPool`.
 *
 * Before adding more props to this, consider whether you should instead be adding a field to the CommentTreeOptions interface.
 */
const CommentsNodeInner = ({ node, hoverPreview, className, ...threadProps }: CommentsNodeProps) => {
  const classes = useStyles(styles);
  const dispatch = useCommentPoolDispatch();
  const captureCommentExpanded = useCaptureCommentExpanded();
  const canSeeDeletedContents = useFilteredCurrentUser(userCanSeeDeletedCommentContents);
  const {
    comment, treeOptions, nestingLevel, isChild, parentAnswerId, isAfterGap, isCollapsed, isSingleLine, isBodyTruncated,
    isExpandable, isNew, isHighlighted, loadReplies, parentToggle, shownParentEvent, children,
  } = node;
  const contentsRef = useRef<HTMLDivElement|null>(null);
  const heightBeforeExpansionRef = useRef<number|null>(shownParentEvent === "openedParent" ? 0 : null);

  // When a comment's parent is shown above it, these are still for that comment
  const ownThreadProps: typeof threadProps = shownParentEvent ? {} : threadProps;
  const childThreadProps: typeof threadProps = shownParentEvent ? threadProps : {};
  const { showExtraChildrenButton, showPinnedOnProfile } = ownThreadProps;

  const { post, noDOMId, onToggleCollapsed } = treeOptions;
  // The replies arrive some time after the comment is expanded, so they're animated along with it
  const [animateWholeThread] = useState(!!loadReplies && isSingleLine);

  useLayoutEffect(() => {
    const element = contentsRef.current;
    const previousHeight = heightBeforeExpansionRef.current;
    heightBeforeExpansionRef.current = null;
    if (!element || previousHeight === null || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const expandedHeight = element.getBoundingClientRect().height;
    if (expandedHeight <= previousHeight) {
      return;
    }

    // Measure the full content before paint, and release the height once the animation ends.
    const animation = element.animate([
      { height: `${previousHeight}px`, overflow: 'clip' },
      { height: `${expandedHeight}px`, overflow: 'clip' },
    ], { duration: 200, easing: 'ease-out' });

    return () => animation.cancel();
  }, [isExpandable]);

  // This renders again when anything under it changes. CommentsItem is memoized so that it doesn't
  // have to as well, which depends on the callbacks that are passed to it being stable.
  const { _id: commentId, parentCommentId } = comment;
  const scrollIntoView = useCallback(() => dispatch({ type: "focusComment", commentId }), [dispatch, commentId]);
  const setSingleLine = useCallback((singleLine: boolean) => {
    dispatch({ type: "setDisplayState", commentId, changes: { singleLine: singleLine ? "untilExpanded" : "never" } });
  }, [dispatch, commentId]);
  const toggleCollapse = useCallback(() => {
    onToggleCollapsed?.();
    dispatch({ type: "setDisplayState", commentId, changes: { collapsed: !isCollapsed } });
  }, [dispatch, commentId, isCollapsed, onToggleCollapsed]);
  const toggleParent = useCallback(() => {
    if (parentCommentId) {
      dispatch({ type: "chooseParent", commentId, choice: { parentCommentId, isShown: parentToggle === "show" } });
    }
  }, [dispatch, commentId, parentCommentId, parentToggle]);

  const onClickFrame = (event: React.MouseEvent) => {
    // Don't stop propagation if the click is inside an active editor, since
    // that would prevent Lexical from dispatching CLICK_COMMAND (which is
    // needed for image selection/resize and other decorator node interactions).
    const isInsideEditor = event.target instanceof HTMLElement && event.target.closest('[contenteditable="true"]');
    if (!isInsideEditor) {
      event.stopPropagation();
    }
    if (isExpandable) {
      heightBeforeExpansionRef.current = animateWholeThread ? null : contentsRef.current?.getBoundingClientRect().height ?? null;
      captureCommentExpanded(node);
      dispatch({ type: "setDisplayState", commentId, changes: expandedDisplayState });
    }
  };

  const hasChildren = children.length > 0;
  const showChildren = loadReplies ? !isSingleLine : hasChildren;
  const hasCollapsibleContents = !comment.deleted || canSeeDeletedContents || showChildren;
  const childrenParentAnswerId = parentAnswerId || (comment.answer && comment._id) || undefined;

  const result = (
    <CommentFrame
      comment={comment}
      treeOptions={treeOptions}
      onClick={onClickFrame}
      id={!noDOMId ? comment._id : undefined}
      nestingLevel={nestingLevel}
      hasChildren={hasChildren && !loadReplies}
      highlighted={isHighlighted}
      isSingleLine={isSingleLine}
      isChild={isChild}
      isNewComment={isNew}
      isReplyToAnswer={!!parentAnswerId}
      hoverPreview={hoverPreview}
      showPinnedOnProfile={showPinnedOnProfile}
      className={className}
    >
      <div ref={contentsRef}>
        {isSingleLine
          ? <AnalyticsContext singleLineComment commentId={comment._id}>
              <AnalyticsTracker eventType="singeLineComment">
                <SingleLineComment
                  treeOptions={treeOptions}
                  comment={comment}
                  nestingLevel={nestingLevel}
                  isParentHidden={parentToggle === "show"}
                  showDescendentCount={!!loadReplies}
                />
              </AnalyticsTracker>
            </AnalyticsContext>
          : <AnalyticsContext singleLineComment={false} commentId={comment._id}>
              <CommentsItem
                treeOptions={treeOptions}
                comment={comment}
                collapsed={isCollapsed}
                truncated={isBodyTruncated}
                nestingLevel={nestingLevel}
                isChild={isChild}
                parentAnswerId={childrenParentAnswerId}
                toggleCollapse={hasCollapsibleContents ? toggleCollapse : undefined}
                key={comment._id}
                scrollIntoView={scrollIntoView}
                setSingleLine={setSingleLine}
                showPinnedOnProfile={showPinnedOnProfile}
                parentToggle={parentToggle}
                toggleParent={toggleParent}
              />
            </AnalyticsContext>
        }
      </div>

      {showChildren && <AnimatedCollapse expanded={!isCollapsed}>
        <div className={loadReplies ? "comments-children" : classes.children}>
          <div className={classes.parentScroll} onClick={scrollIntoView} />
          {showExtraChildrenButton}
          {loadReplies
            ? <LoadedReplies
                commentId={commentId}
                mode={loadReplies}
                post={post}
                nestingLevel={nestingLevel + 1}
                parentAnswerId={childrenParentAnswerId}
              />
            : children.map(child => <CommentsNode key={child.comment._id} node={child} {...childThreadProps} />)}
        </div>
      </AnimatedCollapse>}
    </CommentFrame>
  );
  
  const animatedResult = animateWholeThread
    ? <AnimatedExpansion expanded={!isSingleLine}>{result}</AnimatedExpansion>
    : result;

  if (isAfterGap) {
    return <div className={classes.gapIndicator}>
      {animatedResult}
    </div>
  } else {
    return animatedResult;
  }
}

const CommentsNode = registerComponent('CommentsNode', CommentsNodeInner, {
  areEqual: {
    node: commentDisplayNodesEqual,
  },
  hocs: [withErrorBoundary]
});

export default CommentsNode;
