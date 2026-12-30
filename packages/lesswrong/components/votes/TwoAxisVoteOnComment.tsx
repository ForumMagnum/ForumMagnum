'use client';

import React from 'react';
import { CommentVotingComponentProps } from '@/lib/voting/votingSystemTypes';
import { useVote } from './withVote';
import OverallVoteAxis from "./OverallVoteAxis";
import AgreementVoteAxis from "./AgreementVoteAxis";

const TwoAxisVoteOnComment = ({document, collectionName, votingSystem}: CommentVotingComponentProps) => {
  const voteProps = useVote(document, collectionName, votingSystem);
  return <span className="whitespace-nowrap">
    <OverallVoteAxis
      document={document}
      voteProps={voteProps}
      showBox
    />
    <AgreementVoteAxis
      document={document}
      voteProps={voteProps}
    />
  </span>
}


export default TwoAxisVoteOnComment;


