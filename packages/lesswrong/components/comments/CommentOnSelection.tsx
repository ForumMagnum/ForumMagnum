import React, { createContext, useCallback } from 'react';
import { useDialog } from '../common/withDialog';

import dynamic from 'next/dynamic';
const ReplyCommentDialog = dynamic(() => import("./ReplyCommentDialog"), { ssr: false });

export const CommentOnSelectionContext = createContext<((html: string) => void) | null>(null);

/**
 * CommentOnSelectionContentWrapper: Makes the toolbar that appears when you
 * select text in a post body (PostSelectionToolbar) include a comment button.
 * When that button is clicked, opens a floating comment editor prepopulated
 * with the selected content, wrapped in <blockquote>.
 */
export const CommentOnSelectionContentWrapper = ({post, children}: {
  post: PostsListWithVotes
  children: React.ReactNode,
}) => {
  const { openDialog } = useDialog();
  
  const onClickComment = useCallback((html: string) => {
    openDialog({
      name: "ReplyCommentDialog",
      contents: ({onClose}) => {
        return <ReplyCommentDialog
          onClose={onClose}
          post={post}
          initialHtml={html}
        />
      }
    })
  }, [openDialog, post]);

  return <CommentOnSelectionContext.Provider value={onClickComment}>
    {children}
  </CommentOnSelectionContext.Provider>
}
