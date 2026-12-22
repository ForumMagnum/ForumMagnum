import React from 'react';
import { registerComponent } from '@/lib/vulcan-lib/components';
import withErrorBoundary from '@/components/common/withErrorBoundary';
import { CommentPoolProvider, type CommentPoolOptions } from './CommentPoolProvider';
import { CommentPoolThreads, type CommentPoolThreadsProps } from './CommentPoolThreads';

type CommentPoolProps = CommentPoolOptions & CommentPoolThreadsProps;

/**
 * Some threads of comments, or a single comment. Anywhere that comments are
 * displayed, they're in one of these, or in a `CommentPoolProvider` if there
 * are other things on the page that use the same comments.
 */
const CommentPool = ({
  ignoreUrl,
  scrollContainerRef,
  showExtraChildrenButton,
  hoverPreview,
  showPinnedOnProfile,
  showParentDefault,
  className,
  ...poolOptions
}: CommentPoolProps) => {
  return <CommentPoolProvider {...poolOptions}>
    <CommentPoolThreads
      ignoreUrl={ignoreUrl}
      scrollContainerRef={scrollContainerRef}
      showExtraChildrenButton={showExtraChildrenButton}
      hoverPreview={hoverPreview}
      showPinnedOnProfile={showPinnedOnProfile}
      showParentDefault={showParentDefault}
      className={className}
    />
  </CommentPoolProvider>
}

export default registerComponent('CommentPool', CommentPool, {
  hocs: [withErrorBoundary],
});
