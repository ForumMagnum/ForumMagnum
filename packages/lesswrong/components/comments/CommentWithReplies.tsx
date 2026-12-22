import React, { useState } from 'react';
import { registerComponent } from '@/lib/vulcan-lib/components';
import type { CommentTreeOptions } from './commentTree';
import withErrorBoundary from '../common/withErrorBoundary';
import CommentPool from './CommentPool/CommentPool';
import { defineStyles, useStyles } from '../hooks/useStyles';

const styles = defineStyles("CommentWithReplies", (theme: ThemeType) => ({
  showChildren: {
    padding: 4,
    paddingLeft: 12,
    ...theme.typography.body2,
    color: theme.palette.lwTertiary.main,
    display: "block",
    fontSize: 14,
  },
}))

export interface CommentWithRepliesProps {
  comment: CommentWithRepliesFragment;
  post?: PostsBase;
  lastRead?: Date;
  initialMaxChildren?: number;
  treeOptions?: CommentTreeOptions;
  forceUnTruncated?: boolean;
  forceUnCollapsed?: boolean;
  startExpanded?: boolean;
  className?: string;
}

const CommentWithReplies = ({
  comment,
  post,
  lastRead,
  initialMaxChildren = 3,
  treeOptions,
  forceUnTruncated,
  forceUnCollapsed,
  startExpanded,
  className,
}: CommentWithRepliesProps) => {
  const classes = useStyles(styles);
  const [maxChildren, setMaxChildren] = useState(startExpanded ? 500 : initialMaxChildren);

  if (!comment) return null;
  
  const lastCommentId = comment.latestChildren[0]?._id;
  const renderedChildren = comment.latestChildren.slice(0, maxChildren);
  const extraChildrenCount = Math.max(0, comment.latestChildren.length - renderedChildren.length);

  const showExtraChildrenButton =
    extraChildrenCount > 0 ? (
      <a className={classes.showChildren} onClick={() => setMaxChildren(maxChildren + 500)}>
        Showing {maxChildren} of {comment.latestChildren.length} replies (Click to show all)
      </a>
    ) : null;

  return (
    <CommentPool
      comments={[comment, ...renderedChildren]}
      threadRootId={comment._id}
      hasGaps={extraChildrenCount > 0}
      startTruncated
      topLevelStartsOpen
      expandAll={startExpanded}
      forceUnTruncated={forceUnTruncated ?? startExpanded}
      forceUnCollapsed={forceUnCollapsed ?? startExpanded}
      treeOptions={{
        lastCommentId,
        highlightDate: lastRead,
        condensed: true,
        showPostTitle: true,
        post: post ?? comment.post ?? undefined,
        noDOMId: true,
        ...treeOptions,
      }}
      showExtraChildrenButton={showExtraChildrenButton}
      className={className}
    />
  );
};

export default registerComponent(
  'CommentWithReplies', CommentWithReplies, {
    hocs: [withErrorBoundary]
  }
);


