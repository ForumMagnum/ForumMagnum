import React from 'react';
import classNames from 'classnames';
import type { SyntheticQuadraticVote } from './ReviewVotingPage';

const VOTE_CLASSES = "cursor-pointer px-2.5 font-semibold";

const QuadraticVotingButtons = ({postId, vote, voteForCurrentPost}: {postId: string, vote: any, voteForCurrentPost: SyntheticQuadraticVote|null}) => {
  const clickHandler = (type: 'buy' | 'sell') => {
    vote({
      postId,
      change: (type === 'buy' ? 1 : -1),
      previousValue: voteForCurrentPost?.score,
    })
  }
  return <div className="flex items-center">
    <span className={classNames(VOTE_CLASSES, "type-body2 type-comment")} onClick={() => clickHandler('sell')}>–</span>
    <span className="type-body1 type-comment">{voteForCurrentPost?.score || 0}</span>
    <span className={classNames(VOTE_CLASSES, "type-body2 type-comment")} onClick={() => clickHandler('buy')}>+</span>
  </div>
}

export default QuadraticVotingButtons;


