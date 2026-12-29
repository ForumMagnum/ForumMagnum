import React, { FC, useEffect } from 'react';
import CommentPool from "../comments/CommentPool/CommentPool";
import { singleLineInitialStates } from "../comments/CommentPool/standardInitialStates";
import LoadMore from "../common/LoadMore";
import ContentType from "../posts/PostsPage/ContentType";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { getClassName } from '@/lib/jssStyles';
import type { CommentFrameStyles } from '@/components/comments/CommentFrame';
import type { SingleLineCommentStyles } from '@/components/comments/SingleLineComment';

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

const styles = defineStyles('ShortformTimeBlock', (theme: ThemeType) => ({
  shortformGroup: {
    marginTop: 12,
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 6
  },
  loadMore: {
    marginTop: 6
  },
  shortformItem: {
    [`&.${getClassName<CommentFrameStyles>("CommentFrame", "isSingleLine")}`]: {
      background: theme.palette.panelBackground.bannerAdTranslucent,
      backdropFilter: theme.palette.filters.bannerAdBlur,
      ...(theme.dark && {
        border: "none",
      }),
      [`& .${getClassName<SingleLineCommentStyles>("SingleLineComment", "odd")}:not(:hover)`]: {
        backgroundColor: "transparent",
      },
    },
  },
}))

const ShortformItem: FC<{comment: ShortformComments}> = ({comment}) => {
  const classes = useStyles(styles);
  if (!comment.post) {
    return null;
  }
  return (
    <CommentPool
      className={classes.shortformItem}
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
  const classes = useStyles(styles);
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
    <div className={classes.shortformGroup}>
      <div className={classes.subtitle}>
        <ContentType
          type="shortform"
          label={"Quick Takes"}
        />
      </div>
      {comments.map((comment) =>
        <ShortformItem key={comment._id} comment={comment} />
      )}
      {comments.length < totalCount! &&
        <div className={classes.loadMore}>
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



