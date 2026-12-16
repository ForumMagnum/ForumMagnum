'use client';

import React from 'react';
import moment from 'moment';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import Loading from '@/components/vulcan-core/Loading';

const TargetedDownvotingSummaryQuery = gql(`
  query TargetedDownvotingSummary($moderatorActionId: String!) {
    targetedDownvotingSummary(moderatorActionId: $moderatorActionId) {
      flaggedAt
      distinctPostCount
      lifetimeUpvoteCount
      lifetimeDownvoteCount
      votes {
        votedAt
        voteType
        collectionName
        retracted
        contentAgeDays
      }
    }
  }
`);

const VOTE_TYPE_LABELS: Record<string, string> = {
  bigUpvote: 'Strong up',
  smallUpvote: 'Up',
  smallDownvote: 'Down',
  bigDownvote: 'Strong down',
};

const styles = defineStyles('TargetedDownvotingSummary', (theme: ThemeType) => ({
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    fontSize: 13,
    color: theme.palette.grey[700],
  },
  sectionTitle: {
    textTransform: 'uppercase',
    color: theme.palette.grey[600],
    letterSpacing: '0.5px',
  },
  voteList: {
    display: 'grid',
    gridTemplateColumns: 'auto auto auto 1fr',
    columnGap: 10,
    rowGap: 2,
    maxHeight: 200,
    overflowY: 'auto',
    fontSize: 12,
  },
  downvote: {
    color: theme.palette.error.dark,
  },
  upvote: {
    color: theme.palette.primary.dark,
  },
  retracted: {
    textDecoration: 'line-through',
    opacity: 0.5,
  },
  dim: {
    color: theme.palette.grey[500],
  },
}));

function isDownvote(voteType: string): boolean {
  return voteType === 'smallDownvote' || voteType === 'bigDownvote';
}

function formatContentAge(contentAgeDays: number | null): string {
  if (contentAgeDays === null) return '';
  if (contentAgeDays === 0) return 'same-day content';
  return `${contentAgeDays}d-old content`;
}

const TargetedDownvotingSummary = ({ moderatorActionId }: { moderatorActionId: string }) => {
  const classes = useStyles(styles);
  const { data, loading } = useQuery(TargetedDownvotingSummaryQuery, {
    variables: { moderatorActionId },
    ssr: false,
  });

  if (loading) return <Loading />;
  const summary = data?.targetedDownvotingSummary;

  if (!summary) {
    return <div className={classes.root}>
      <div className={classes.sectionTitle}>Targeted downvoting</div>
      <div className={classes.dim}>No downvotes found around this flag. They may have been nullified.</div>
    </div>;
  }

  const activeVotes = summary.votes.filter(vote => !vote.retracted);
  const downvotes = activeVotes.filter(vote => isDownvote(vote.voteType));
  const strongDownvoteCount = downvotes.filter(vote => vote.voteType === 'bigDownvote').length;
  const retractedCount = summary.votes.length - activeVotes.length;

  return (
    <div className={classes.root}>
      <div className={classes.sectionTitle}>Targeted downvoting (author hidden)</div>
      <div>
        Within a day of the flag, {downvotes.length} standing downvotes ({strongDownvoteCount} strong) on one
        author's content, across {summary.distinctPostCount} posts.
        {retractedCount > 0 && ` ${retractedCount} votes since retracted.`}
      </div>
      <div>
        All-time on this author: {summary.lifetimeUpvoteCount} up, {summary.lifetimeDownvoteCount} down.
      </div>
      <div className={classes.voteList}>
        {summary.votes.map((vote, i) => <React.Fragment key={i}>
          <span className={classNames(classes.dim, vote.retracted && classes.retracted)}>
            {moment(vote.votedAt).format('MMM D, h:mm:ss a')}
          </span>
          <span className={classNames(isDownvote(vote.voteType) ? classes.downvote : classes.upvote, vote.retracted && classes.retracted)}>
            {VOTE_TYPE_LABELS[vote.voteType] ?? vote.voteType}
          </span>
          <span className={classNames(vote.retracted && classes.retracted)}>
            {vote.collectionName === 'Comments' ? 'Comment' : vote.collectionName}
          </span>
          <span className={classNames(classes.dim, vote.retracted && classes.retracted)}>
            {formatContentAge(vote.contentAgeDays)}
          </span>
        </React.Fragment>)}
      </div>
    </div>
  );
};

export default TargetedDownvotingSummary;
