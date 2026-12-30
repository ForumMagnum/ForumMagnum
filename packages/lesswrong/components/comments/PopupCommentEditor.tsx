import React from 'react';
import { Card } from "@/components/widgets/Paper";
import CloseIcon from '@/lib/vendor/@material-ui/icons/src/Close';
import CommentsNewForm, { CommentsNewFormProps } from './CommentsNewForm';

/**
 * PopupCommentEditor: A floating comment editor. Used when you click the
 * comment button on a selected-text toolbar, and for writing reviews in the
 * LW yearly review. Provides styling, and should be combined with a wrapper
 * like `ReplyCommentDialog` and created with `openDialog`.
 *
 * title: Shown in a title-bar above the comment editor
 * guidelines: (Optional) Shown above the comment editor, below the titlebar,
 *   styled as part of the window content.
 * commentFormProps: Passed through to CommentsNewForm. Used for things like
 *   specifying what post the comment is on, and prefilling props.
 * onClose: Called when the window is closed.
 */
const PopupCommentEditor = ({title, guidelines, commentFormProps, onClose}: {
  title: React.ReactNode,
  guidelines?: React.ReactNode,
  commentFormProps: Partial<CommentsNewFormProps>,
  onClose: () => void,
}) => {
  return <Card className="fixed right-2 bottom-2 z-comment-box-popup w-[600px] bg-panel-default max-md:right-0 max-md:bottom-0 max-md:w-full">
    <div className="relative bg-grey-100 px-5 py-2">
      <div className="mt-1 type-body2 font-semibold">
        {title}
      </div>
      <CloseIcon className="absolute top-2.5 right-2 h-5 cursor-pointer text-grey-400 hover:text-grey-600" onClick={onClose}/>
      {guidelines}
    </div>
    <div className="px-5 pt-5 pb-3">
      <CommentsNewForm
        enableGuidelines={false}
        padding={false}
        successCallback={onClose}
        interactionType="comment"
        formProps={{
          maxHeight: true
        }}
        {...commentFormProps}
      />
    </div>
  </Card>
}

export default PopupCommentEditor;


