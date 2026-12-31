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

const TagVoteActivityRow = ({vote}: {
  vote: TagVotingActivity,
}) => {
  const voteProps = useVote(vote.tagRel!, "TagRels")
  const {fail, reason: whyYouCantVote} = useVoteButtonsDisabled();
  if (!vote.tagRel?.post || !vote.tagRel?.tag)
    return null;
  
  const canVote = !fail;
  
  return (
    <tr key={vote._id} className="type-body2 type-small-text text-grey-600">
      <td><UsersName documentId={vote.userId ?? undefined}/></td>
      <td className="max-w-[316px] pr-4"> <TagSmallPostLink hideMeta post={vote.tagRel?.post}/> </td>
      <td className="max-w-[216px] pr-4">
        <FooterTag tag={vote.tagRel?.tag} tagRel={vote.tagRel} hideScore smallText hoverable={true} />
      </td>
      <td className="text-center">{vote.power} {vote.isUnvote && <span title="Unvote">(unv.)</span>}</td>
      <td className="text-center"><FormatDate date={vote.votedAt!}/></td>
      <td className="text-center text-[1.4rem]">
        <div className="w-[50px]">
          <OverallVoteButton
            orientation="left"
            color="error"
            upOrDown="Downvote"
            enabled={canVote}
            {...voteProps}
          />
          <span className="relative -bottom-px m-[5px] text-[1.2rem]">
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
    <div className="bg-panel-default px-3 pt-0.5 pb-3 type-content-numerals shadow-default">
      {showHeaders && <h2>Wikitag Voting</h2>}
      <table>
        <tbody>
          <tr>
            <td className="type-body2"> User </td>
            <td className="type-body2"> Post Title </td>
            <td className="type-body2"> Wikitag </td>
            <td className="type-body2"> Pow </td>
            <td className="type-body2"> When </td>
            <td className="type-body2"> Vote </td>
          </tr>
          {votes?.map(vote => <TagVoteActivityRow key={vote._id} vote={vote}/>)}
        </tbody>
      </table>
      <LoadMore {...loadMoreProps} />
    </div>
  </SingleColumnSection>
}


export default TagVoteActivity;


