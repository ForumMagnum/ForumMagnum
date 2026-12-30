import React from 'react';
import { Typography } from "../common/Typography";
import Loading from "../vulcan-core/Loading";
import CommentPool from "./CommentPool/CommentPool";
import { standardInitialStates } from "./CommentPool/standardInitialStates";
import LoadMore from "../common/LoadMore";
import { NetworkStatus } from "@apollo/client";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { CommentsListWithParentMetadataMultiQuery } from './queries';

const RecentComments = ({selector, limit, truncated=false, showPinnedOnProfile=false, showParentDefault=false, noResultsMessage="No Comments Found"}: {
  selector: CommentSelector,
  limit?: number,
  truncated?: boolean,
  showPinnedOnProfile?: boolean,
  showParentDefault?: boolean,
  noResultsMessage?: string,
}) => {
  const { data, networkStatus, loadMoreProps } = useQueryWithLoadMore(CommentsListWithParentMetadataMultiQuery, {
    variables: {
      selector,
      limit: limit ?? 10,
      enableTotal: false,
    },
  });

  const results = data?.comments?.results;

  const loadingInitial = networkStatus === NetworkStatus.loading;
  // Filter out comments where the user doesn't have access to the post or tag (mostly for posts that are converted to draft)
  const validResults = results?.filter(comment => comment.post?._id || comment.tag?._id)

  if (!loadingInitial && validResults && !validResults.length) {
    return (<Typography variant="body2">{noResultsMessage}</Typography>)
  }
  if (loadingInitial || !validResults) {
    return <div className="min-h-screen">
      <Loading />
    </div>
  }
  
  return <div className="sm:mr-8">
    {validResults.map(comment =>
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
          showPinnedOnProfile={showPinnedOnProfile}
          showParentDefault={showParentDefault}
        />
      </div>
    )}
    <LoadMore {...loadMoreProps} />
  </div>
}

export default RecentComments;


