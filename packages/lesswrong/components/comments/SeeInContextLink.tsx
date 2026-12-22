import React from 'react';
import { isSpecialClick } from '@/lib/utils/eventUtils';
import { usePrimaryCommentPool } from './CommentPool/CommentPoolContext';

/** Goes to a comment that's displayed somewhere else on the page, in the place where it is in the main comments section */
const SeeInContextLink = ({ comment, className, onClick }: {
  comment: Pick<CommentsList, "_id"|"answer"|"parentAnswerId">,
  className?: string,
  onClick?: () => void,
}) => {
  const primaryCommentPool = usePrimaryCommentPool();
  // A question's answers, and the comments on them, are displayed separately from the main comments section
  const commentPool = (comment.answer || comment.parentAnswerId) ? null : primaryCommentPool;

  const handleClick = (event: React.MouseEvent) => {
    if (isSpecialClick(event)) {
      return;
    }
    onClick?.();
    if (!commentPool) {
      return;
    }
    if (!commentPool.entriesById.has(comment._id)) {
      // If the URL had the hash of a comment that isn't loaded, the post page would show it as a permalink
      event.preventDefault();
    }
    commentPool.revealComment(comment._id);
  }

  return <a href={`#${comment._id}`} className={className} onClick={handleClick}>
    See in context
  </a>
}

export default SeeInContextLink;
