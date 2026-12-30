"use client";

import React, { useState } from 'react';
import groupBy from 'lodash/groupBy';
import sortBy from 'lodash/sortBy';
import { useCurrentUser } from '../common/withUser';
import { userIsAdmin } from '../../lib/vulcan-users/permissions';
import FormatDate from "../common/FormatDate";
import PostsItemMetaInfo from "../posts/PostsItemMetaInfo";
import Loading from "../vulcan-core/Loading";
import Error404 from "../common/Error404";
import { Typography } from "../common/Typography";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const reviewAdminDashboardMultiQuery = gql(`
  query multiReviewVoteReviewAdminDashboardQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {
    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...reviewAdminDashboard
      }
      totalCount
    }
  }
`);

const ReviewAdminDashboard = ({year}: {year: string}) => {
  const currentUser = useCurrentUser()
  
  const [sortField, setSortField] = useState('votes');

  // TODO: fix the bug where for some reason this doesn't work for 2020 votes
  const { data, loading: votesLoading } = useQuery(reviewAdminDashboardMultiQuery, {
    variables: {
      selector: { reviewVotesAdminDashboard: { year } },
      limit: 5000,
      enableTotal: true,
    },
    fetchPolicy: 'network-only',
    notifyOnNetworkStatusChange: true,
  });

  const votes = data?.reviewVotes?.results;
  const totalCount = data?.reviewVotes?.totalCount;

  // NOTE: this is for showing top-karma users and seeing if they voted
  // it didn't seem that important, and with the 5000 vote limit, it seemed
  // not worth the extra load time. But leaving in incase we want to revert

  // const { results: users, loading: usersLoading } = useMulti({
  //   terms: {view: "reviewAdminUsers", limit: 500},
  //   collectionName: "Users",
  //   fragmentName: "UsersWithReviewInfo",
  //   fetchPolicy: 'network-only'
  // })

  if (!userIsAdmin(currentUser)) {
    return <Error404/>
  }

  const userRows = sortBy(
    Object.entries(groupBy(votes, (vote) => vote.userId)),
    obj => {
      const user = obj[1][0].user;
      if (sortField === 'votes') {
        return -obj[1].length;
      } else if (sortField === 'karma') {
        return -(user?.karma || 0);
      } else {
        return 0;
      }
    }
  ) 

  return <div className="flex justify-around">
    <div>
      <Typography variant="display1">Users ({userRows.length})</Typography>
      <br/>
      <div className="flex" >
        <PostsItemMetaInfo className="w-[50px] text-grey-400!">
          <b>Count</b>
        </PostsItemMetaInfo>
        <PostsItemMetaInfo className="w-[100px]">
          <b onClick={() => setSortField('votes')}><a>Votes</a></b>
        </PostsItemMetaInfo>
        <PostsItemMetaInfo className="w-[100px]">
          <b onClick={() => setSortField('karma')}><a>Karma</a></b>
        </PostsItemMetaInfo>
        <PostsItemMetaInfo className="w-[200px]">
          <b>Username</b>
        </PostsItemMetaInfo>
      </div>
      <p><i>Users with at least 1 vote</i></p>
      {votes && userRows.map((userRow, i) => {
        // eslint-disable-next-line no-console
        return <div key={userRow[0]} className="flex" onClick={()=> console.log(userRow)}>
          <PostsItemMetaInfo className="w-[50px] text-grey-400!">
            {i+1}
          </PostsItemMetaInfo>
          <PostsItemMetaInfo className="w-[100px]">
            {userRow[1].length}
          </PostsItemMetaInfo>
          <PostsItemMetaInfo className="w-[100px]">
            {userRow[1][0].user?.karma}
          </PostsItemMetaInfo>
          <PostsItemMetaInfo className="w-[200px]">
            {userRow[1][0].user?.displayName}
          </PostsItemMetaInfo>
        </div>
      })}
      {/* <p><i>1000+ karma users</i></p>
      {usersLoading && <Loading/>}
      {users && users.map((user, i) => {
        return <div key={user._id} className={classes.voteItem}>
          <PostsItemMetaInfo className={classes.count}>
            {i+1}
          </PostsItemMetaInfo>
          <PostsItemMetaInfo className={classes.karma}>
            {user.reviewVoteCount}
          </PostsItemMetaInfo>
          <PostsItemMetaInfo className={classes.karma}>
            {user.karma}
          </PostsItemMetaInfo>
          <PostsItemMetaInfo className={classes.author}>
            <UsersNameDisplay user={user}/>
          </PostsItemMetaInfo>
        </div>
      })} */}
    </div>

    <div>
      <Typography variant="display1">All Votes ({totalCount})</Typography>
      {totalCount && totalCount > 5000 && <p><em>Only showing first 5000</em></p>}
      <br/>
      {votesLoading && <Loading/>}
      <div className="flex" >
        <PostsItemMetaInfo className="w-10">
          <b>Date</b>
        </PostsItemMetaInfo>
        <PostsItemMetaInfo className="w-[100px]">
          <b>Karma</b>
        </PostsItemMetaInfo>
        <PostsItemMetaInfo className="w-[200px]">
          <b>Username</b>
        </PostsItemMetaInfo>
      </div>
      {/* eslint-disable-next-line no-console */}
      {votes && votes.map(vote=><div className="flex" key={vote._id} onClick={() => console.log(vote)}>
        <PostsItemMetaInfo className="w-10">
          <FormatDate date={vote.createdAt}/>
        </PostsItemMetaInfo>
        <PostsItemMetaInfo className="w-[100px]">
          {vote.user?.karma}
        </PostsItemMetaInfo>
        <PostsItemMetaInfo className="w-[200px]">
          {vote.user?.displayName}
        </PostsItemMetaInfo>
      </div>)}
    </div>
  </div>
}

export default ReviewAdminDashboard;


