import React from 'react';
import type { VotingSystem, NamesAttachedReactionsCommentBottomProps, CommentVotingComponentProps, VotingPropsDocument } from '@/lib/voting/votingSystemTypes';
import { useVote } from '../withVote';
import type { LikesList } from '@/lib/voting/reactionsAndLikes';
import { useCurrentUser } from '@/components/common/withUser';
import { userIsAdmin } from '@/lib/vulcan-users/permissions.ts';
import classNames from 'classnames';
import { useDialog } from '@/components/common/withDialog';
import LoginPopup from "../../users/LoginPopup";
import { NamesAttachedReactionsCommentBottom } from "./NamesAttachedReactionsVoteOnComment";
import LWTooltip from "../../common/LWTooltip";
import ForumIcon from "../../common/ForumIcon";

export const ReactionsAndLikesVoteOnComment = ({document, collectionName, votingSystem, isSelected=false}: {
  document: VotingPropsDocument,
  collectionName: VoteableCollectionName,
  votingSystem: VotingSystem,
  isSelected?: boolean,
}) => {
  return <ReactionsAndLikesVote
    document={document}
    collectionName={collectionName} votingSystem={votingSystem}
    isSelected={isSelected}
  />
}

export const ReactionsAndLikesVote = ({
  document,
  collectionName,
  votingSystem,
  isSelected=false,
  stylingVariant="default",
  className,
}: CommentVotingComponentProps & {
  isSelected?: boolean,
  stylingVariant?: "default" | "buttonRow",
  className?: string,
}) => {
  const currentUser = useCurrentUser();
  const { openDialog } = useDialog();

  const voteProps = useVote(document, collectionName, votingSystem);
  const usersWhoLiked: LikesList = voteProps.document?.extendedScore?.usersWhoLiked ?? [];
  const likeCount = usersWhoLiked.length;
  const baseScore = voteProps.document?.baseScore ?? 0;
  const currentUserLikesIt = voteProps.document.currentUserVote === "smallUpvote" || voteProps.document.currentUserVote === "bigUpvote";
  
  const toggleLike = async (ev: React.MouseEvent) => {
    ev.stopPropagation();
    ev.preventDefault();

    if (!currentUser) {
      openDialog({
        name: "LoginPopup",
        contents: ({onClose}) => <LoginPopup onClose={onClose}/>
      });
    } else if (currentUserLikesIt) {
      await voteProps.vote({
        document: voteProps.document,
        voteType: "neutral",
        extendedVote: document?.currentUserExtendedVote,
      });
    } else {
      await voteProps.vote({
        document: voteProps.document,
        voteType: "bigUpvote",
        extendedVote: document?.currentUserExtendedVote,
      });
    }
  }

  const maxUsersToShow = 10;

  const voteScoreTooltip = <div>
    {<div><strong>Click to {currentUserLikesIt ? "unlike" : "like"}</strong></div>}
    {usersWhoLiked.length > 0 && <div>Liked by: {usersWhoLiked.slice(0, maxUsersToShow).map(u => u.displayName).join(", ")}
      {usersWhoLiked.length > maxUsersToShow && <span> +{usersWhoLiked.length - maxUsersToShow} others</span>}
    </div>}
    {userIsAdmin(currentUser) && <div>(admin visible only) baseScore: {baseScore}</div>}
  </div>
  
  const likeCountElement = stylingVariant === "buttonRow"
    ? <span className="ml-0.5 pb-0.5 align-middle type-body2 type-comment text-grey-700">{`${likeCount}`}</span>
    : <span className="ml-px pb-0.5 align-middle font-sans text-[0.9rem] font-medium">{likeCount}</span>;

  return <div className={className}>
    <LWTooltip title={voteScoreTooltip} disabledOnMobile={true}>
      <div
        className={classNames(
          "group/like-button flex cursor-pointer items-center",
          isSelected ? "text-grey-600" : "text-grey-800",
        )}
        onClick={toggleLike}
      >
        <ForumIcon icon={currentUserLikesIt ? "ThumbUp" : "ThumbUpOutline"} className={classNames(
          "mr-0.5 align-middle [--icon-size:16px]",
          isSelected && "group-hover/like-button:opacity-70",
        )} />
        {likeCount>0 && likeCountElement}
      </div>
    </LWTooltip>
  </div>
}

export const ReactionsAndLikesCommentBottom = ({
  document, commentBodyRef, voteProps, post, collectionName, votingSystem
}: NamesAttachedReactionsCommentBottomProps) => {
  return <NamesAttachedReactionsCommentBottom
    document={document} commentBodyRef={commentBodyRef}
    voteProps={voteProps} post={post}
    collectionName={collectionName} votingSystem={votingSystem}
  />
}


