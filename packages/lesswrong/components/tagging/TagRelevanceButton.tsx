import React from 'react';
import classNames from 'classnames';

import { useDialog } from '../common/withDialog';
import { useTracking } from '../../lib/analyticsEvents';
import { useCurrentUser } from '../common/withUser';
import LoginPopup from "../users/LoginPopup";

const TagRelevanceButton = ({document, voteType, vote, label, cancelVote}: {
  document: TagRelMinimumFragment,
  voteType: string,
  vote: (props: {document: TagRelMinimumFragment, voteType: string|null, collectionName: CollectionNameString, currentUser: UsersCurrent}) => void,
  label: React.ReactNode,
  cancelVote?: boolean // if this is set, the styling for the voted/non-voted status will be inverted (i.e. you click the button to cancel an existing vote)
}) => {
  const currentUser = useCurrentUser();

  const { openDialog } = useDialog();
  const { captureEvent } = useTracking();

  const wrappedVote = (voteType: string) => {
    if(!currentUser){
      openDialog({
        name: "LoginPopup",
        contents: ({onClose}) => <LoginPopup onClose={onClose} />
      });
    } else {
      vote({document, voteType: null, collectionName: "TagRels", currentUser});
      captureEvent("vote", {collectionName: "TagRels"});
    }
  }

  const handleClick = () => {
    wrappedVote(voteType)
  }

  const voted = (document.currentUserVote === voteType)

  return <a className={classNames(
    "mr-4 type-body2 type-small-text",
    (cancelVote ? !voted : voted) ? "-mt-1.5 rounded-[2px] bg-panel-darken10 p-1.5 text-grey-900" : "text-grey-600",
  )} onClick={handleClick}>
    {label}
  </a>
}

export default TagRelevanceButton;


