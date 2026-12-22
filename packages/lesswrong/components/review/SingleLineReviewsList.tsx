import React from 'react';
import { REVIEW_YEAR } from '../../lib/reviewUtils';
import CommentPool from "../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../comments/CommentPool/standardInitialStates";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const CommentsListWithParentMetadataMultiQuery = gql(`
  query multiCommentSingleLineReviewsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentsListWithParentMetadata
      }
      totalCount
    }
  }
`);

const SingleLineReviewsList = () => {
  const { data } = useQuery(CommentsListWithParentMetadataMultiQuery, {
    variables: {
      selector: { reviews: { reviewYear: REVIEW_YEAR, sortBy: "new" } },
      limit: 3,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const results = data?.comments?.results;
  return <div>
    {results?.map(comment =>
        <div key={comment._id}>
          <CommentPool
            treeOptions={{
              condensed: true,
              singleLineCollapse: true,
              hideSingleLineMeta: true,
              singleLinePostTitle: true,
              showPostTitle: true,
              post: comment.post || undefined,
            }}
            getInitialStates={standardInitialStates({ forceSingleLine: true })}
            comments={[comment]}
          />
        </div>
      )}
  </div>
}

export default SingleLineReviewsList;


