import React from 'react';
import classNames from 'classnames';
import type { SyntheticQuadraticVote } from './ReviewVotingPage';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("QuadraticVotingButtons", (theme: ThemeType) => ({
  root: {
    display: "flex",
    alignItems: "center"
  },
  vote: {
    fontWeight: 600,
    paddingLeft: 10,
    paddingRight: 10,
    cursor: "pointer"
  },
}))


const QuadraticVotingButtons = ({postId, vote, voteForCurrentPost}: {postId: string, vote: any, voteForCurrentPost: SyntheticQuadraticVote|null}) => {
  const classes = useStyles(styles);
  const clickHandler = (type: 'buy' | 'sell') => {
    vote({
      postId,
      change: (type === 'buy' ? 1 : -1),
      previousValue: voteForCurrentPost?.score,
    })
  }
  return <div className={classes.root}>
    <span className={classNames("type-body2 type-comment", classes.vote)} onClick={() => clickHandler('sell')}>–</span>
    <span className="type-body1 type-comment">{voteForCurrentPost?.score || 0}</span>
    <span className={classNames("type-body2 type-comment", classes.vote)} onClick={() => clickHandler('buy')}>+</span>
  </div>
}

export default QuadraticVotingButtons;


