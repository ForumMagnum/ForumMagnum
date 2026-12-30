import React from 'react';
import Loading from "../vulcan-core/Loading";
import CommentPool from "../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../comments/CommentPool/standardInitialStates";
import SubSection from "../common/SubSection";
import CommentOnPostWithReplies from "../comments/CommentOnPostWithReplies";
import LoadMore from "../common/LoadMore";
import ContentStyles from "../common/ContentStyles";
import { maybeDate } from '@/lib/utils/dateUtils';
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";

const CommentWithRepliesFragmentMultiQuery = gql(`
  query multiCommentReviewPostCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentWithRepliesFragment
      }
      totalCount
    }
  }
`);

const ReviewPostComments = ({terms, title, post, singleLine, placeholderCount, hideReviewVoteButtons, singleLineCollapse}: {
  terms: CommentsViewTerms,
  title?: string,
  post: PostsList,
  singleLine?: boolean,
  placeholderCount?: number,
  hideReviewVoteButtons?: boolean
  singleLineCollapse?: boolean
}) => {
  const { view, limit, ...selectorTerms } = terms;
  const { data, loading, loadMoreProps } = useQueryWithLoadMore(CommentWithRepliesFragmentMultiQuery, {
    variables: {
      selector: { [view]: selectorTerms },
      limit: 5,
      enableTotal: false,
    },
    fetchPolicy: 'cache-and-network',
  });

  const results = data?.comments?.results;

  const placeholderArray = new Array(placeholderCount).fill(1)

  if (!results?.length && !placeholderCount) return null

  return (
    <div>
      {title && <div className="mt-5 mb-3 text-[1rem] text-grey-700">
        {loading && <Loading/>}
        {results && results.length}{" "}
        {title}
        {(!results || results.length !== 1) && "s"}
      </div>}
      <SubSection>
        {loading && !results && <div>
          {placeholderArray.map((pl,i) =>
            <ContentStyles contentType="comment"
              className="my-0 mb-1 flex h-[30px] w-full rounded-sm border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] bg-panel-default px-2 pt-1 whitespace-nowrap text-dim60 italic hover:bg-grey-300"
              key={`placeholder${post._id}${new Date()}${i}`}
            >
              Loading...
            </ContentStyles>
          )}
        </div>}
        {singleLine ? <CommentPool
          treeOptions={{
            highlightDate: maybeDate(post.lastVisitedAt ?? undefined),
            hideSingleLineMeta: true,
            hideReviewVoteButtons: hideReviewVoteButtons,
            singleLineCollapse: singleLineCollapse,
            enableHoverPreview: false,
            post: post,
          }}
          getInitialStates={standardInitialStates({ startTruncated: true, forceSingleLine: true })}
          comments={results}
          expandAllOnSearch
        />
        : <div>
          {results && results.map((comment) => <CommentOnPostWithReplies key={comment._id} comment={comment} post={post}/>)}
          <LoadMore {...loadMoreProps} />
        </div>}
      </SubSection>
    </div>
  );
};

export default ReviewPostComments;


