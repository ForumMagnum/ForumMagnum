'use client';
import React from 'react';
import { CommentVotingComponentProps } from '@/lib/voting/votingSystemTypes';
import { useVote } from './withVote';
import OverallVoteAxis from "./OverallVoteAxis";

const VoteOnComment = ({document, collectionName, votingSystem}: CommentVotingComponentProps) => {
  const voteProps = useVote(document, collectionName, votingSystem);
  return <OverallVoteAxis
    document={document}
    voteProps={voteProps}
    showBox={false}
  />
}

export default VoteOnComment;
