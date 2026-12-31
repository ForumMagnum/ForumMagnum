import React from 'react';
import {AnalyticsContext} from "../../lib/analyticsEvents";
import moment from 'moment';
import Loading from "../vulcan-core/Loading";
import SectionTitle from "../common/SectionTitle";
import PostsItem from "../posts/PostsItem";
import CommentPool from "../comments/CommentPool/CommentPool";
import { truncatedInitialStates } from "../comments/CommentPool/standardInitialStates";
import LoadMore from "../common/LoadMore";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";

const UserVotesWithDocumentMultiQuery = gql(`
  query multiVoteVoteHistoryTabQuery($selector: VoteSelector, $limit: Int, $enableTotal: Boolean) {
    votes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...UserVotesWithDocument
      }
      totalCount
    }
  }
`);

const VoteHistoryTab = () => {
  const defaultLimit = 10;
  const pageSize = 30;

  const { data, loading, loadMoreProps } = useQueryWithLoadMore(UserVotesWithDocumentMultiQuery, {
    variables: {
      selector: { userVotes: { collectionNames: ["Posts", "Comments"] } },
      limit: defaultLimit,
      enableTotal: false,
    },
    itemsPerPage: pageSize,
  });

  const votes = data?.votes?.results;

  /**
   * Returns either a PostItem or CommentsNode, depending on the content type
  */
  const getContentItemNode = (vote: UserVotesWithDocument) => {
    if (vote.post) {
      const item = vote.post;
      return (
        <div key={item._id} className="mb-[17px] max-[715px]:mb-2.5 max-[400px]:mb-2">
          <PostsItem post={item} isVoteable />
        </div>
      );
    } else if (vote.comment) {
      const item = vote.comment;
      return <CommentPool
        key={item._id}
        comments={[item]}
        treeOptions={{showPostTitle: true, post: item.post || undefined}}
        getInitialStates={truncatedInitialStates}
      />
    }
    return null
  }
  if (loading && !votes) {
    return <Loading />
  }
  if (!votes) {
    return null
  }
  if (!votes.length) {
    return <div className="mb-10 text-[14px] leading-[1.6em] font-medium text-grey-600">{"You haven't voted on anything yet."}</div>
  }
  
  // group the posts/comments by when the user voted on them ("Today", "Yesterday", and "Older")
  const todaysContent = votes.filter(v => moment(v.votedAt).isSame(moment(), 'day'))
  const yesterdaysContent = votes.filter(v => moment(v.votedAt).isSame(moment().subtract(1, 'day'), 'day'))
  const olderContent = votes.filter(v => moment(v.votedAt).isBefore(moment().subtract(1, 'day'), 'day'))
  
  return <AnalyticsContext pageSectionContext="voteHistoryTab">
    {!!todaysContent.length && <SectionTitle title="Today"/>}
    {todaysContent.map((vote) => getContentItemNode(vote))}
    {!!yesterdaysContent.length && <SectionTitle title="Yesterday"/>}
    {yesterdaysContent.map((vote) => getContentItemNode(vote))}
    {!!olderContent.length && <SectionTitle title="Older"/>}
    {olderContent.map((vote) => getContentItemNode(vote))}
    <div>
      <LoadMore
        {...loadMoreProps}
        loadingClassName="m-0! pt-1.5 pl-2.5 text-left"
      />
    </div>
  </AnalyticsContext>
}

export default VoteHistoryTab;
