import React, { FC, useEffect } from 'react';
import CommentPool from "../comments/CommentPool/CommentPool";
import { singleLineInitialStates } from "../comments/CommentPool/standardInitialStates";
import LoadMore from "../common/LoadMore";
import ContentType from "../posts/PostsPage/ContentType";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";

const ShortformCommentsMultiQuery = gql(`
  query multiCommentShortformTimeBlockQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...ShortformComments
      }
      totalCount
    }
  }
`);

const ShortformItem: FC<{comment: ShortformComments}> = ({comment}) => {
  if (!comment.post) {
    return null;
  }
  return (
    <CommentPool
      className="[&.CommentFrame-isSingleLine]:bg-panel-banner-ad-translucent [&.CommentFrame-isSingleLine]:backdrop-filter-none dark:[&.CommentFrame-isSingleLine]:border-none dark:[&.CommentFrame-isSingleLine]:backdrop-blur-[10px] [&.CommentFrame-isSingleLine]:[&_.SingleLineComment-odd]:not-hover:bg-transparent"
      treeOptions={{
        post: comment.post || undefined,
      }}
      getInitialStates={singleLineInitialStates}
      comments={[comment]}
      loadReplies="all"
    />
  );
}

const ShortformTimeBlock  = ({reportEmpty, before, after, terms}: {
  reportEmpty: () => void,
  before: string
  after: string
  terms: CommentsViewTerms,
}) => {
  const { view, ...rest } = terms;
  const { data, loading, loadMoreProps } = useQueryWithLoadMore(ShortformCommentsMultiQuery, {
    variables: {
      selector: { [view]: { ...rest, before, after } },
      limit: 5,
      enableTotal: true,
    },
    fetchPolicy: 'cache-and-network',
    itemsPerPage: 50,
  });

  const comments = data?.comments?.results;
  const { loadMore, preload } = loadMoreProps;

  const totalCount = data?.comments?.totalCount ?? 0;

  useEffect(() => {
    if (!loading && !comments?.length && reportEmpty) {
      reportEmpty()
    }
  }, [loading, comments, reportEmpty]);

  if (!comments?.length) return null

  return <div>
    <div className="mt-3">
      <div className="my-1.5">
        <ContentType
          type="shortform"
          label={"Quick Takes"}
        />
      </div>
      {comments.map((comment) =>
        <ShortformItem key={comment._id} comment={comment} />
      )}
      {comments.length < totalCount! &&
        <div className="mt-1.5">
          <LoadMore
            loadMore={loadMore}
            preload={preload}
            count={comments.length}
            totalCount={totalCount}
          />
        </div>
      }
    </div>
  </div>
}

export default ShortformTimeBlock;


