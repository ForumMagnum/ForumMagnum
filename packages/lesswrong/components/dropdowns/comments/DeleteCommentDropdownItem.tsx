import React from 'react';
import { useMessages } from '../../common/withMessages';
import { userCanModerateComment } from '../../../lib/collections/users/helpers';
import { useDialog } from '../../common/withDialog'
import { useModerateComment } from './withModerateComment';
import { useCurrentUser } from '../../common/withUser';
import { userIsAdmin, userIsAdminOrMod, userOwns } from '../../../lib/vulcan-users/permissions';
import DeleteCommentDialog from "./DeleteCommentDialog";
import DropdownItem from "../DropdownItem";

const DeleteCommentDropdownItem = ({comment, post, tag}: {
  comment: CommentsListBase,
  post?: PostsBase,
  tag?: TagBasicInfo,
}) => {
  const currentUser = useCurrentUser();
  const {openDialog} = useDialog();
  const {flash} = useMessages();
  const {moderateCommentMutation} = useModerateComment();

  const showDeleteDialog = () => {
    openDialog({
      name: "DeleteCommentDialog",
      contents: ({onClose}) => <DeleteCommentDialog
        onClose={onClose}
        comment={comment}
      />
    });
  }

  const handleUndoDelete = async (event: React.MouseEvent) => {
    event.preventDefault();
    try {
      await moderateCommentMutation({
        commentId: comment._id,
        deleted:false,
        deletedReason:"",
      })
      flash({
        messageString: "Successfully restored comment",
        type: "success",
      });
    } catch(e) {
      flash(e.message);
    }
  }

  if (!currentUser || (!post && !tag)) {
    return null;
  }
  const moderationPermission = userCanModerateComment(currentUser, post ?? null, tag ?? null, comment);
  if (!moderationPermission.canModerate) {
    const ownsCommentOrPost = userOwns(currentUser, comment) || (!!post && userOwns(currentUser, post));
    if (comment.deleted || !ownsCommentOrPost) {
      return null;
    }
    return (
      <DropdownItem
        title="Delete"
        disabled
        tooltip={moderationPermission.reason}
      />
    );
  }
  if (!comment.deleted) {
    if (comment.directChildrenCount > 0 && !userIsAdmin(currentUser)) {
      return (
        <DropdownItem
          title="Delete"
          disabled
          tooltip="You can't delete a comment that has replies."
        />
      );
    }
    return (
      <DropdownItem
        title="Delete"
        onClick={showDeleteDialog}
      />
    );
  } else if (
    userIsAdminOrMod(currentUser)
    || comment.deletedByUserId === currentUser._id
  ) {
    return (
      <DropdownItem
        title={"Undo Delete"}
        onClick={handleUndoDelete}
      />
    );
  } else {
    return null;
  }
}

export default DeleteCommentDropdownItem;
