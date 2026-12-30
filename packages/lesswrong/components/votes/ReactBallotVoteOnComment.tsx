'use client';

import React from 'react';
import { reactBallotStandaloneReactions, reactBallotAxes } from '@/lib/voting/constants';
import type { ReactBallotStandaloneReaction, ReactBallotAxis, CommentVotingComponentProps } from '@/lib/voting/votingSystemTypes';
import { useVote } from './withVote';
import { useHover } from '../common/withHover';
import { useDialog } from '../common/withDialog';
import { useCurrentUserId } from '../common/withUser';
import classNames from 'classnames';
import chunk from 'lodash/chunk';
import { VotingProps } from './votingProps';
import VoteArrowIcon from "./VoteArrowIcon";
import LoginPopup from "../users/LoginPopup";
import AxisVoteButton from "./AxisVoteButton";
import OverallVoteAxis from "./OverallVoteAxis";
import PopperCard from "../common/PopperCard";

const VOTE_BUTTON_CLASSES = "mr-1.5 inline-block w-[140px] cursor-pointer p-1 text-[16px] hover:bg-grey-250";

const BallotRow = ({axis, voteProps}: {
  axis: ReactBallotAxis,
  voteProps: VotingProps<VoteableTypeClient>,
}) => {
  return <div>
    <AxisDirectionButton axis={axis} direction="up" voteProps={voteProps}/>
    <AxisDirectionButton axis={axis} direction="down" voteProps={voteProps}/>
  </div>
}

const AxisDirectionButton = ({axis, voteProps, direction}: {
  axis: ReactBallotAxis,
  voteProps: VotingProps<VoteableTypeClient>,
  direction: "up"|"down",
}) => {
  return (
    <AxisVoteButton
      VoteIconComponent={({animation, ...rest}) => {
        const { eventHandlers, state } = animation;
        return <div
          {...eventHandlers}
          className={classNames(VOTE_BUTTON_CLASSES, state.mode==="idle" && state.vote !== "neutral" && "bg-grey-200")}
        >
          <span className="text-[25px] leading-[0.6]">
            <VoteArrowIcon animation={animation} {...rest} alwaysColored />
          </span>
          <span className="ml-2">
            {direction==="up" ? axis.goodLabel : axis.badLabel}
          </span>
        </div>
      }}
      axis={axis.name}
      orientation={direction}
      color={direction==="up" ? "secondary" : "error"}
      upOrDown={direction==="up" ? "Upvote" : "Downvote"}
      enabled
      {...voteProps}
    />
  );
}

const AxisScoreDisplay = ({axis, voteProps}: {
  axis: ReactBallotAxis,
  voteProps: VotingProps<VoteableTypeClient>,
}) => {
  const score = voteProps?.document?.extendedScore?.[axis.name] || 0;
  if (score===0) return null;
  const label = axis.scoreLabel;
  
  return <div className="mr-1 inline-block rounded-sm border border-grey-alpha/8 px-1.5 pt-2 pb-1.5">
    <span className="mr-1.5">{score}</span>
    <span>{label}</span>
  </div>;
}

const ReactionDisplay = ({reaction, voteProps}: {
  reaction: ReactBallotStandaloneReaction,
  voteProps: VotingProps<VoteableTypeClient>,
}) => {
  const count = voteProps.document?.extendedScore?.[reaction.name] || 0;
  if (!count) return null;
  const emoji = reaction.icon;
  return <div className="mr-1 inline-block rounded-sm border border-grey-alpha/8 px-1.5 pt-2 pb-1.5">{emoji} {count}</div>
}

const BallotStandaloneReaction = ({reaction, voteProps}: {
  reaction: ReactBallotStandaloneReaction,
  voteProps: VotingProps<VoteableTypeClient>,
}) => {
  const emoji = reaction.icon;
  const isSelected = !!voteProps.document?.currentUserExtendedVote?.[reaction.name];
  const { openDialog } = useDialog();
  const currentUserId = useCurrentUserId();
  
  return <div className={classNames(VOTE_BUTTON_CLASSES, isSelected && "bg-grey-200")} onClick={async ev => {
    if(!currentUserId){
      openDialog({
        name: "LoginPopup",
        contents: ({onClose}) => <LoginPopup onClose={onClose}/>
      });
    } else {
      await voteProps.vote({
        document: voteProps.document,
        voteType: voteProps.document.currentUserVote || null,
        extendedVote: {
          ...voteProps.document.currentUserExtendedVote,
          [reaction.name]: !isSelected,
        },
      });
    }
  }}>
    {reaction.icon} {reaction.label}
  </div>
}

const ReactBallotVoteOnComment = ({document, collectionName, votingSystem}: CommentVotingComponentProps) => {
  const voteProps = useVote(document, collectionName, votingSystem);
  const { hover, anchorEl, eventHandlers } = useHover();
  
  return <span {...eventHandlers}>
    <OverallVoteAxis
      document={document}
      voteProps={voteProps}
      showBox={false}
    />
    
    <span className="pl-4 font-sans text-[12px] leading-[0.6]">
      {reactBallotAxes.map(axis =>
        <AxisScoreDisplay key={axis.name} axis={axis} voteProps={voteProps}/>
      )}
      {reactBallotStandaloneReactions.map(reaction =>
        <ReactionDisplay key={reaction.name} reaction={reaction} voteProps={voteProps}/>
      )}
    </span>
    
    {hover && <PopperCard open={!!hover} anchorEl={anchorEl} placement="bottom-start">
      <div className="inline-block p-4">
        {reactBallotAxes.map(axis =>
          <BallotRow key={axis.name} axis={axis} voteProps={voteProps}/>
        )}
        <div className="h-3"/>
        {chunk(reactBallotStandaloneReactions, 2).map((row,i) => <div key={i}>
          {row.map(reaction => <BallotStandaloneReaction key={reaction.name} reaction={reaction} voteProps={voteProps}/>)}
        </div>)}
        
        <div>
          <span>Overall</span>
          <OverallVoteAxis
            document={document}
            voteProps={voteProps}
            showBox={false}
          />
        </div>
      </div>
    </PopperCard>}
  </span>
}


export default ReactBallotVoteOnComment


