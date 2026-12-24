import React from 'react';
import { registerComponent } from '@/lib/vulcan-lib/components';
import withErrorBoundary from '@/components/common/withErrorBoundary';
import { CommentPoolProvider, type CommentPoolOptions } from './CommentPoolProvider';
import { CommentPoolThreads, type CommentPoolThreadsProps } from './CommentPoolThreads';

type CommentPoolProps = CommentPoolOptions & CommentPoolThreadsProps;

/** Some threads of comments, or a single comment */
const CommentPool = ({
  ignoreUrl,
  showExtraChildrenButton,
  hoverPreview,
  showPinnedOnProfile,
  className,
  ...poolOptions
}: CommentPoolProps) => {
  return <CommentPoolProvider {...poolOptions}>
    <CommentPoolThreads
      ignoreUrl={ignoreUrl}
      showExtraChildrenButton={showExtraChildrenButton}
      hoverPreview={hoverPreview}
      showPinnedOnProfile={showPinnedOnProfile}
      className={className}
    />
  </CommentPoolProvider>
}

export default registerComponent('CommentPool', CommentPool, {
  hocs: [withErrorBoundary],
});
