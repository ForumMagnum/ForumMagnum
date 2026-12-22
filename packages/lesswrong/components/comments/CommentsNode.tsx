import React, { useRef, useLayoutEffect, useState } from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import withErrorBoundary from '../common/withErrorBoundary';
import { AnalyticsContext } from "../../lib/analyticsEvents"
import CommentFrame from './CommentFrame';
import SingleLineComment from "./SingleLineComment";
import CommentsItem from "./CommentsItem/CommentsItem";
import AnalyticsTracker from "../common/AnalyticsTracker";
import Loading from '../vulcan-core/Loading';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import AnimatedExpansion from '../common/AnimatedExpansion';
import AnimatedCollapse from '../common/AnimatedCollapse';
import { useCommentPoolDispatch } from './CommentPool/CommentPoolContext';
import { commentDisplayNodesEqual, type CommentDisplayNode } from './CommentPool/commentPoolDisplay';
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
  /**
   * Determines whether to expand this comment's parent comment (if it exists) by default.
   * 
   * Default: false.  Currently only used in the comment moderation tab.
   */
  showParentDefault?: boolean,
  className?: string,
}

interface CommentsNodeProps extends RootCommentDisplayProps {
  node: CommentDisplayNode,
  isLoadingReplies?: boolean,
}

/**
 * CommentsNode: A node in a comment tree, passes through to CommentsItems to handle rendering a specific comment,
 * recurses to handle reply comments in the tree. The state of the comment, such as whether it's expanded, belongs
 * to the comment pool that it's in; to show a comment, use a `CommentPool`.
 *
 * Before adding more props to this, consider whether you should instead be adding a field to the CommentTreeOptions interface.
 */
const CommentsNodeInner = ({ node, isLoadingReplies, showExtraChildrenButton, hoverPreview, showPinnedOnProfile=false, showParentDefault=false, className }: CommentsNodeProps) => {
  const classes = useStyles(styles);
  const dispatch = useCommentPoolDispatch();
  const captureCommentExpanded = useCaptureCommentExpanded();
  const contentsRef = useRef<HTMLDivElement|null>(null);
  const heightBeforeExpansionRef = useRef<number|null>(null);

  const {
    comment, treeOptions, nestingLevel, isChild, parentCommentId, parentAnswerId, isAfterGap,
    isCollapsed, isSingleLine, isBodyTruncated, isExpandable, isNew, isHighlighted, loadsReplies, children,
  } = node;
  const { post, noDOMId, onToggleCollapsed } = treeOptions;
  // The replies arrive some time after the comment is expanded, so they're animated along with it
  const [animateWholeThread] = useState(loadsReplies && isSingleLine);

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

  const scrollIntoView = () => dispatch({ type: "focusComment", commentId: comment._id });
  const setSingleLine = (singleLine: boolean) => dispatch({ type: "setDisplayState", commentId: comment._id, changes: { singleLine: singleLine ? "untilExpanded" : "never" } });
  const toggleCollapse = () => {
    onToggleCollapsed?.();
    dispatch({ type: "setDisplayState", commentId: comment._id, changes: { collapsed: !isCollapsed } });
  };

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
      dispatch({ type: "expandComment", commentId: comment._id });
    }
  };

  const hasChildren = children.length > 0;
  const showLoadedReplies = loadsReplies && !isSingleLine;
  const showChildren = loadsReplies ? showLoadedReplies : hasChildren;

  const result = (
    <CommentFrame
      comment={comment}
      treeOptions={treeOptions}
      onClick={onClickFrame}
      id={!noDOMId ? comment._id : undefined}
      nestingLevel={nestingLevel}
      hasChildren={hasChildren && !loadsReplies}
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
                  parentCommentId={parentCommentId}
                  hideKarma={post?.hideCommentKarma}
                  showDescendentCount={loadsReplies}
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
                parentCommentId={parentCommentId}
                parentAnswerId={parentAnswerId || (comment.answer && comment._id) || undefined}
                toggleCollapse={toggleCollapse}
                key={comment._id}
                scrollIntoView={scrollIntoView}
                setSingleLine={setSingleLine}
                showPinnedOnProfile={showPinnedOnProfile}
                showParentDefault={showParentDefault}
              />
            </AnalyticsContext>
        }
      </div>

      {showChildren && <AnimatedCollapse expanded={!isCollapsed}>
        <div className={loadsReplies ? "comments-children" : classes.children}>
          <div className={classes.parentScroll} onClick={scrollIntoView} />
          {showExtraChildrenButton}
          {isLoadingReplies && <Loading/>}
          {children.map(child => <CommentsNode key={child.comment._id} node={child} />)}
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
