"use client";
import React from 'react';
import { getUserFromResults } from '../users/UsersProfile';
import { slugify } from '@/lib/utils/slugify';
import CommentPool from "./CommentPool/CommentPool";
import { standardInitialStates } from "./CommentPool/standardInitialStates";
import LoadMore from "../common/LoadMore";
import SingleColumnSection from "../common/SingleColumnSection";
import SectionTitle from "../common/SectionTitle";
import Loading from "../vulcan-core/Loading";
import { NetworkStatus } from "@apollo/client";
import { useQuery } from '@/lib/crud/useQuery';
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";
import { defineStyles, useStyles } from '../hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const CommentsListWithParentMetadataMultiQuery = gql(`
  query multiCommentUserCommentsRepliesQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentsListWithParentMetadata
      }
      totalCount
    }
  }
`);

const UsersProfileMultiQuery = gql(`
  query multiUserUserCommentsRepliesQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {
    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...UsersProfile
      }
      totalCount
    }
  }
`);

const styles = defineStyles("UserCommentsReplies", (theme: ThemeType) =>  ({
  root: {
    [breakpoints.up('sm')]: {
      marginRight: 32,
    }
  }
}));

const UserCommentsReplies = ({slug}: {
  slug: string
}) => {
  const classes = useStyles(styles);
  const normalizedSlug = slugify(slug);

  const { data } = useQuery(UsersProfileMultiQuery, {
    variables: {
      selector: { usersProfile: { slug: normalizedSlug } },
      limit: 10,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const userResults = data?.users?.results;
  const user = getUserFromResults(userResults ?? null)
  const { data: dataCommentsListWithParentMetadata, networkStatus, loadMoreProps } = useQueryWithLoadMore(CommentsListWithParentMetadataMultiQuery, {
    variables: {
      selector: { allRecentComments: { authorIsUnreviewed: null, userId: user?._id } },
      limit: 50,
      enableTotal: false,
    },
    skip: !user,
  });

  const results = dataCommentsListWithParentMetadata?.comments?.results;

  const loadingInitial = networkStatus === NetworkStatus.loading;
  
  if (loadingInitial || !user) return <Loading />
  if (!results || results.length < 1) return <SingleColumnSection>
    This user has not made any comments
  </SingleColumnSection>

  return (
    <SingleColumnSection>
      <SectionTitle title={`All of ${user.displayName}'s Comments + Replies`}/>
      <div className={classes.root}>
        {results.map(comment =>
          <div key={comment._id}>
            <CommentPool
              treeOptions={{
                condensed: false,
                post: comment.post || undefined,
                tag: comment.tag || undefined,
                showPostTitle: true,
              }}
              comments={[comment]}
              getInitialStates={standardInitialStates({ startTruncated: true, forceNotSingleLine: true })}
              loadReplies="direct"
            />
          </div>
        )}
        <LoadMore {...loadMoreProps} />
      </div>
    </SingleColumnSection>
  )
};

export default UserCommentsReplies;


