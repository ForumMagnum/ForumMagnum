"use client";

import React from 'react';
import { sectionTitleStyle } from '../common/SectionTitle';
import CommentPool from "./CommentPool/CommentPool";
import { standardInitialStates } from "./CommentPool/standardInitialStates";
import Loading from "../vulcan-core/Loading";
import LoadMore from "../common/LoadMore";
import SingleColumnSection from "../common/SingleColumnSection";
import { Typography } from "../common/Typography";
import { NetworkStatus } from "@apollo/client";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const CommentsListWithParentMetadataMultiQuery = gql(`
  query multiCommentModeratorCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentsListWithParentMetadata
      }
      totalCount
    }
  }
`);

const styles = defineStyles('ModeratorComments', (theme: ThemeType) =>  ({
  root: {
    [breakpoints.up('sm')]: {
      marginRight: 32,
    }
  },
  title: {
    marginBottom: 8,
    ...sectionTitleStyle(theme),
  },
}))


const ModeratorComments = ({terms={view: "moderatorComments"}, truncated=true, noResultsMessage="No Comments Found"}: {
  terms?: CommentsViewTerms,
  truncated?: boolean,
  noResultsMessage?: string,
}) => {
  const classes = useStyles(styles);
  const { view, limit, ...selectorTerms } = terms;
  const { data, networkStatus, loadMoreProps } = useQueryWithLoadMore(CommentsListWithParentMetadataMultiQuery, {
    variables: {
      selector: { [view]: selectorTerms },
      limit: limit ?? 10,
      enableTotal: false,
    },
  });

  const results = data?.comments?.results;

  const loadingInitial = networkStatus === NetworkStatus.loading;
  if (!loadingInitial && results && !results.length) {
    return (<Typography variant="body2">{noResultsMessage}</Typography>)
  }
  if (loadingInitial || !results) {
    return <Loading />
  }

  return (
    <SingleColumnSection>
      <div className={classes.title}>Moderator Comments</div>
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
              getInitialStates={standardInitialStates({ startTruncated: truncated, forceNotSingleLine: true })}
            />
          </div>
        )}
        <LoadMore {...loadMoreProps} />
      </div>
    </SingleColumnSection>
  )
}

export default ModeratorComments;



