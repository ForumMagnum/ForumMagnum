"use client";

import React from 'react';
import { useVote } from '../votes/withVote';
import { useVoteButtonsDisabled } from '../votes/useVoteButtonsDisabled';
import FormatDate from "../common/FormatDate";
import OverallVoteButton from "../votes/OverallVoteButton";
import FooterTag from "./FooterTag";
import UsersName from "../users/UsersName";
import TagSmallPostLink from "./TagSmallPostLink";
import SingleColumnSection from "../common/SingleColumnSection";
import LoadMore from "../common/LoadMore";
import NewTagsList from "./NewTagsList";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const TagVotingActivityMultiQuery = gql(`
  query multiVoteTagVoteActivityQuery($selector: VoteSelector, $limit: Int, $enableTotal: Boolean) {
    votes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...TagVotingActivity
      }
      totalCount
    }
  }
`);

const styles = defineStyles("TagVoteActivity", (theme: ThemeType) => ({
  voteRow: {
    ...theme.typography.body2,
    ...theme.typography.smallText,
    color: theme.palette.grey[600]
  },
  headerCell: {
    ...theme.typography.body2,
  },
  votingCell: {
    textAlign: "center",
    fontSize: '1.4rem'
  },
  voteButtons: {
    width: 50
  },
  postCell: {
    maxWidth: 316,
    paddingRight: 16
  },
  tagCell: {
    maxWidth: 216,
    paddingRight: 16
  },
  score: {
    fontSize: '1.2rem',
    position: "relative",
    bottom: -1,
    margin: 5
  },
  smallCell: {
    textAlign: "center"
  },
  tagVotingTable: {
    background: theme.palette.panelBackground.default,
    padding: 12,
    paddingTop: 2,
    overflowX: "auto",
    "& table": { width: "100%", borderCollapse: "collapse" },
    "& td, & th": { padding: "8px 6px", borderTop: theme.palette.border.faint },
    "& th": { textAlign: "left", whiteSpace: "nowrap" },
    ...theme.typography.commentStyle,
    boxShadow: theme.palette.boxShadow.default,
  }
}))

const TagVoteActivityRow = ({vote}: {
  vote: TagVotingActivity,
}) => {
  const classes = useStyles(styles);
  const voteProps = useVote(vote.tagRel!, "TagRels")
  const {fail, reason: whyYouCantVote} = useVoteButtonsDisabled();
  if (!vote.tagRel?.post || !vote.tagRel?.tag)
    return null;
  
  const canVote = !fail;
  
  return (
    <tr key={vote._id} className={classes.voteRow}>
      <td><UsersName documentId={vote.userId ?? undefined}/></td>
      <td className={classes.postCell}> <TagSmallPostLink hideMeta post={vote.tagRel?.post}/> </td>
      <td className={classes.tagCell}>
        <FooterTag tag={vote.tagRel?.tag} tagRel={vote.tagRel} hideScore smallText hoverable={true} />
      </td>
      <td className={classes.smallCell}>{vote.power} {vote.isUnvote && <span title="Unvote">(unv.)</span>}</td>
      <td className={classes.smallCell}><FormatDate date={vote.votedAt!}/></td>
      <td className={classes.votingCell}>
        <div className={classes.voteButtons}>
          <OverallVoteButton
            orientation="left"
            color="error"
            upOrDown="Downvote"
            enabled={canVote}
            {...voteProps}
          />
          <span className={classes.score}>
            {voteProps.baseScore}
          </span>
          <OverallVoteButton
            orientation="right"
            color="secondary"
            upOrDown="Upvote"
            enabled={canVote}
            {...voteProps}
          />
        </div>
      </td>
    </tr>
  );
}

const TagVoteActivity = ({showHeaders = true, showNewTags = true, limit = 200, itemsPerPage = 200}: {
  showHeaders?: boolean,
  showNewTags?: boolean,
  limit?: number,
  itemsPerPage?: number
}) => {
  const classes = useStyles(styles);
  const { data, loadMoreProps } = useQueryWithLoadMore(TagVotingActivityMultiQuery, {
    variables: {
      selector: { tagVotes: {} },
      limit: limit,
      enableTotal: false,
    },
    itemsPerPage,
  });

  const votes = data?.votes?.results;

  return <SingleColumnSection>
    {showNewTags && <NewTagsList />}
    <div className={classes.tagVotingTable}>
      {showHeaders && <h2>Wikitag Voting</h2>}
      {votes?.length === 0 ? <p>No recent votes.</p> : <table>
        <tbody>
          <tr>
            <th scope="col" className={classes.headerCell}> User </th>
            <th scope="col" className={classes.headerCell}> Post Title </th>
            <th scope="col" className={classes.headerCell}> Wikitag </th>
            <th scope="col" className={classes.headerCell}> Power </th>
            <th scope="col" className={classes.headerCell}> When </th>
            <th scope="col" className={classes.headerCell}> Vote </th>
          </tr>
          {votes?.map(vote => <TagVoteActivityRow key={vote._id} vote={vote}/>)}
        </tbody>
      </table>}
      <LoadMore {...loadMoreProps} />
    </div>
  </SingleColumnSection>
}


export default TagVoteActivity;


