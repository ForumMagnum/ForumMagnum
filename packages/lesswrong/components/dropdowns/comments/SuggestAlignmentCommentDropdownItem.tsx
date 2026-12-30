import React from 'react';
import { userCanDo } from '../../../lib/vulcan-users/permissions';
import { useCurrentUser } from '../../common/withUser';
import ExposurePlus1 from '@/lib/vendor/@material-ui/icons/src/ExposurePlus1';
import Undo from '@/lib/vendor/@material-ui/icons/src/Undo';
import DropdownItem from "../DropdownItem";
import OmegaIcon from "../../icons/OmegaIcon";
import { useMutation } from "@apollo/client/react";
import { SetCommentSuggestedForAlignmentMutation } from '../../alignment-forum/alignmentSuggestionMutations';

const OMEGA_ICON_CLASSES = "absolute! top-[7px]! left-0 opacity-30";

const SuggestAlignmentCommentDropdownItem = ({comment, post}: {
  comment: CommentsListBase,
  post?: PostsDetails,
}) => {
  const currentUser = useCurrentUser();
  const [setCommentSuggestedForAlignment] = useMutation(SetCommentSuggestedForAlignmentMutation);

  if (
    !post?.af ||
    comment.af ||
    !currentUser ||
    !userCanDo(currentUser, 'comments.alignment.suggest') ||
    comment.draft
  ) {
    return null;
  }

  const userHasSuggested = comment.suggestForAlignmentUserIds &&
    comment.suggestForAlignmentUserIds.includes(currentUser!._id);
  if (!userHasSuggested) {
    return (
      <DropdownItem
        title="Suggest for Alignment"
        onClick={() => void setCommentSuggestedForAlignment({
          variables: { commentId: comment._id, suggested: true }
        })}
        icon={() =>
          <span className="relative w-6">
            <OmegaIcon className={OMEGA_ICON_CLASSES}/>
            <ExposurePlus1 className="ml-2 w-5 text-max-intensity"/>
          </span>
        }
      />
    );
  }

  return (
    <DropdownItem
      title="Unsuggest for Alignment"
      onClick={() => (
        void setCommentSuggestedForAlignment({
          variables: { commentId: comment._id, suggested: false }
        })
      )}
      icon={() =>
        <span className="relative w-6">
          <OmegaIcon className={OMEGA_ICON_CLASSES}/>
          <Undo className="ml-2 w-5 text-max-intensity"/>
        </span>
      }
    />
  );
}

export default SuggestAlignmentCommentDropdownItem;
