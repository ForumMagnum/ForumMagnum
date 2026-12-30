import React, { useState } from 'react';
import { registerComponent } from '@/lib/vulcan-lib/components';
import type { CommentTreeOptions } from './commentTree';
import withErrorBoundary from '../common/withErrorBoundary';
import CommentPool from './CommentPool/CommentPool';
import { standardInitialStates } from './CommentPool/standardInitialStates';

export interface CommentWithRepliesProps {
  comment: CommentWithRepliesFragment;
  post?: PostsBase;
  initialMaxChildren?: number;
  treeOptions?: CommentTreeOptions;
  forceUnTruncated?: boolean;
  forceUnCollapsed?: boolean;
}

const CommentWithReplies = ({
  comment,
  post,
  initialMaxChildren = 3,
  treeOptions,
  forceUnTruncated,
  forceUnCollapsed,
}: CommentWithRepliesProps) => {
  const [maxChildren, setMaxChildren] = useState(initialMaxChildren);

  if (!comment) return null;
  
  const renderedChildren = comment.latestChildren.slice(0, maxChildren);
  const extraChildrenCount = Math.max(0, comment.latestChildren.length - renderedChildren.length);

  const showExtraChildrenButton =
    extraChildrenCount > 0 ? (
      <a className="block py-1 pr-1 pl-3 type-body2 text-[14px] text-lw-tertiary-main" onClick={() => setMaxChildren(maxChildren + 500)}>
        Showing {maxChildren} of {comment.latestChildren.length} replies (Click to show all)
      </a>
    ) : null;

  return (
    <CommentPool
      comments={[comment, ...renderedChildren]}
      threadRootId={comment._id}
      treeOptions={{
        condensed: true,
        showPostTitle: true,
        post: post ?? comment.post ?? undefined,
        noDOMId: true,
        ...treeOptions,
      }}
      getInitialStates={standardInitialStates({
        startTruncated: true,
        condensed: true,
        repliesStartSingleLine: treeOptions?.isSideComment,
        topLevelStartsOpen: true,
        forceUnTruncated,
        forceUnCollapsed,
      })}
      showExtraChildrenButton={showExtraChildrenButton}
    />
  );
};

export default registerComponent(
  'CommentWithReplies', CommentWithReplies, {
    hocs: [withErrorBoundary]
  }
);


