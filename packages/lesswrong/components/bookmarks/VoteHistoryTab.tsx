import React from 'react';
import {AnalyticsContext} from "../../lib/analyticsEvents";
import moment from 'moment';
import { commentsNodeRootMarginBottom } from '../../themes/globalStyles/globalStyles';
import { breakpoints } from '@/lib/breakpoints';
import Loading from "../vulcan-core/Loading";
import SectionTitle from "../common/SectionTitle";
import PostsItem from "../posts/PostsItem";
import CommentPool from "../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../comments/CommentPool/standardInitialStates";
import LoadMore from "../common/LoadMore";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '../hooks/useStyles';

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

const styles = defineStyles('VoteHistoryTab', (theme: ThemeType) => ({
  empty: {
    color: theme.palette.grey[600],
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontWeight: 500,
    fontSize: 14,
    lineHeight: "1.6em",
    marginBottom: 40,
  },
  loadMoreSpinner: {
    textAlign: 'left',
    paddingTop: 6,
    paddingLeft: 10,
    margin: 0
  },
  postItem: {
    marginBottom: commentsNodeRootMarginBottom,
    [breakpoints.down('smallish')]: {
      marginBottom: 10,
    },
    [breakpoints.down('tiny')]: {
      marginBottom: 8,
    },
  },
}))

const VoteHistoryTab = () => {
  const classes = useStyles(styles);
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
        <div key={item._id} className={classes.postItem}>
          <PostsItem post={item} isVoteable />
        </div>
      );
    } else if (vote.comment) {
      const item = vote.comment;
      return <CommentPool
        key={item._id}
        comments={[item]}
        treeOptions={{showPostTitle: true, post: item.post || undefined}}
        getInitialStates={standardInitialStates({ startTruncated: true, forceNotSingleLine: true })}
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
    return <div className={classes.empty}>{"You haven't voted on anything yet."}</div>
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
        loadingClassName={classes.loadMoreSpinner}
      />
    </div>
  </AnalyticsContext>
}

export default VoteHistoryTab;
