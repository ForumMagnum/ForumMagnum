import React from 'react';
import { REVIEW_YEAR } from "../../lib/reviewUtils";
import { Link } from '../../lib/reactRouterWrapper';
import { commentGetPageUrlFromIds } from '../../lib/collections/comments/helpers';
import { AnalyticsContext } from '../../lib/analyticsEvents';
import ErrorBoundary from "../common/ErrorBoundary";
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const CommentsListWithParentMetadataMultiQuery = gql(`
  query multiCommentLatestReviewQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentsListWithParentMetadata
      }
      totalCount
    }
  }
`);

const LatestReview = () => {
  const { data } = useQuery(CommentsListWithParentMetadataMultiQuery, {
    variables: {
      selector: { reviews: { reviewYear: REVIEW_YEAR, sortBy: "new" } },
      limit: 1,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const commentResults = data?.comments?.results;

  if (!commentResults?.length) return null
  const comment = commentResults[0]
  if (!comment.post || !comment.postId) return null

  const href = commentGetPageUrlFromIds({
    postId: comment.postId,
    commentId: comment._id,
    postSlug: comment.post.slug,
  });
  return (
    <ErrorBoundary>
      <AnalyticsContext pageSubsectionContext="latestReview">
        <PostsTooltip
          postId={comment.postId}
          commentId={comment._id}
          placement="bottom-start"
          clickable
          pageElementContext="frontpageReviewWidget"
          pageElementSubContext="latestReviews"
        >
          <div className="mr-[15px] shrink grow overflow-hidden p-1.5 text-left whitespace-nowrap max-sm:hidden">
            <Link to={href} className="relative -top-0.5 type-comment text-grey-600">
              Latest Review: <span className="block text-primary-main">
                {comment.post.title}
              </span>
            </Link>
          </div>
        </PostsTooltip>
      </AnalyticsContext>
    </ErrorBoundary>
  );
}

export default LatestReview;


