import React from 'react';
import { useMessages } from '../../common/withMessages';
import { useApolloClient, useMutation } from "@apollo/client/react";
import { useCurrentUser } from '../../common/withUser';
import { userCanDo } from '../../../lib/vulcan-users/permissions';
import ArrowRightAlt from '@/lib/vendor/@material-ui/icons/src/ArrowRightAlt';
import Undo from '@/lib/vendor/@material-ui/icons/src/Undo';
import DropdownItem from "../DropdownItem";
import OmegaIcon from "../../icons/OmegaIcon";
import { gql } from "@/lib/generated/gql-codegen";

const AlignmentCommentMutation = gql(`
  mutation alignmentComment($commentId: String!, $af: Boolean!) {
    alignmentComment(commentId: $commentId, af: $af) {
      ...CommentsList
    }
  }
`);

const OMEGA_ICON_CLASSES = "absolute! top-[7px]! left-0 opacity-30";

const MoveToAlignmentCommentDropdownItem = ({comment, post}: {
  comment: CommentsListBase,
  post?: PostsBase,
}) => {
  const currentUser = useCurrentUser();
  const client = useApolloClient();
  const {flash} = useMessages();
  const [setAlignmentComment] = useMutation(AlignmentCommentMutation);

  const handleMoveToAlignmentCommentForum = async () => {
    await setAlignmentComment({
      variables: { commentId: comment._id, af: true }
    })
    await client.resetStore()
    flash("Comment and its parents moved to AI Alignment Forum")
  }

  const handleRemoveFromAlignmentForum = async () => {
    await setAlignmentComment({
      variables: { commentId: comment._id, af: false }
    })

    await client.resetStore()
    flash("Comment and its children removed from AI Alignment Forum")
  }

  if (!post?.af || !userCanDo(currentUser, 'comments.alignment.move.all') || comment.draft) {
    return null;
  }
  if (!comment.af) {
    return (
      <DropdownItem
        title="Move to Alignment"
        onClick={handleMoveToAlignmentCommentForum}
        icon={() => (
          <span className="relative w-6">
            <OmegaIcon className={OMEGA_ICON_CLASSES}/>
            <ArrowRightAlt className="ml-2 text-max-intensity"/>
          </span>
        )}
      />
    );
  }
  return (
    <DropdownItem
      title="Remove from Alignment"
      onClick={handleRemoveFromAlignmentForum}
      icon={() => (
        <span className="relative w-6">
          <OmegaIcon className={OMEGA_ICON_CLASSES} />
          <Undo className="ml-2 w-5 text-max-intensity"/>
        </span>
      )}
    />
  );
}

export default MoveToAlignmentCommentDropdownItem;


