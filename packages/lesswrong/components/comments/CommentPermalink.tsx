import { useForumType } from '@/components/hooks/useForumType';
import React, { useMemo, useState } from 'react';
import classNames from 'classnames';
import orderBy from 'lodash/orderBy';
import { commentIsHiddenPendingReview } from '../../lib/collections/comments/helpers';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import Loading from "../vulcan-core/Loading";
import Divider from "../common/Divider";
import InlineSelect from "../common/InlineSelect";
import CommentOnPostWithReplies from "./CommentOnPostWithReplies";
import CommentWithReplies from "./CommentWithReplies";
import SeeInContextLink from "./SeeInContextLink";
import { useStyles } from '../hooks/useStyles';
import { defineStyles } from '../hooks/defineStyles';
import { useCurrentUserId, useFilteredCurrentUser } from '../common/withUser';
import { userIsAdminOrMod } from '@/lib/vulcan-users/permissions';
import { breakpoints } from '@/lib/breakpoints';
import type { ForumTypeString } from '@/lib/instanceSettings';
import { NarrationCommentPlaceContext, usePublishedPermalinkNarrationComments } from '../narration/narrationComments';

const CommentWithRepliesFragmentQuery = gql(`
  query CommentPermalink($documentId: String) {
    comment(input: { selector: { documentId: $documentId } }) {
      result {
        ...CommentWithRepliesFragment
      }
    }
  }
`);

type ReplySorting = "newest"|"oldest"|"top";

interface ReplySortOption {
  value: ReplySorting
  label: string
}

const replySortOptions: ReplySortOption[] = [
  { value: "newest", label: "newest" },
  { value: "oldest", label: "oldest" },
  { value: "top", label: "top scoring" },
];

function sortReplies(replies: CommentsList[], sorting: ReplySorting, forumType: ForumTypeString): CommentsList[] {
  const getPostedAt = (reply: CommentsList) => new Date(reply.postedAt).getTime();
  switch (sorting) {
    case "newest":
      return orderBy(replies, getPostedAt, "desc");
    case "oldest":
      return orderBy(replies, getPostedAt, "asc");
    case "top": {
      const scoreField = forumType === "AlignmentForum" ? "afBaseScore" : "baseScore";
      return orderBy(replies, [reply => reply[scoreField] ?? 0, getPostedAt], ["desc", "desc"]);
    }
  }
}

const styles = defineStyles("CommentPermalink", (theme: ThemeType) => ({
  root: {
    ...theme.typography.body2,
    ...theme.typography.commentStyle,
    marginTop: 64
  },
  dividerMargins: {
    marginTop: 150,
    marginBottom: 150,
  },
  permalinkLabel: {
    color: theme.palette.grey[600],
    marginBottom: 16,
    marginLeft: 10,
    [breakpoints.down('md')]: {
      marginTop: 16
    }
  },
  labelWithSorting: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    columnGap: 16,
    marginRight: 10,
  },
  seeInContext: {
    textAlign: "right",
    color: theme.palette.lwTertiary.main,
    marginRight: 10
  },
}))

const CommentPermalink = ({
  documentId,
  post,
  silentLoading=false,
}: {
  documentId: string,
  post?: PostsBase,
  silentLoading?: boolean,
}) => {
  const { forumType } = useForumType();
  const classes = useStyles(styles);
  const currentUserId = useCurrentUserId();
  const currentUserIsAdminOrMod = useFilteredCurrentUser(userIsAdminOrMod);

  const { data, loading, error, refetch } = useQuery(CommentWithRepliesFragmentQuery, {
    variables: { documentId: documentId },
  });
  const loadedComment = data?.comment?.result;
  const [replySortOption, setReplySortOption] = useState(replySortOptions[0]);
  const comment = useMemo(() => loadedComment && {
    ...loadedComment,
    latestChildren: sortReplies(loadedComment.latestChildren, replySortOption.value, forumType),
  }, [loadedComment, replySortOption, forumType]);
  usePublishedPermalinkNarrationComments(comment);

  if (silentLoading && !comment) return null;

  if (error || (!comment && !loading)) return (
    <div>Comment not found</div>
  )
  
  if (loading) return <Loading />

  if (!comment || !documentId) return null
  
  const hiddenPendingReview = commentIsHiddenPendingReview(comment, forumType) && !comment.rejected;
  const isOwnUnreviewedComment = hiddenPendingReview && currentUserId === comment.userId;

  // if the site is currently hiding comments by unreviewed authors, check if we need to hide this comment
  if (hiddenPendingReview && !isOwnUnreviewedComment && !currentUserIsAdminOrMod) return <div className={classes.root}>
    <div className={classes.permalinkLabel}>
      Comment Permalink 
      <p>Error: Sorry, this comment is hidden</p>
    </div>
    <div className={classes.dividerMargins}>
      <Divider />
    </div>
  </div>

  const treeOptions = {
    refetch,
    showPostTitle: false,
  };
  
  // If there's a `?commentId=...` in the URL for a comment but the comment is
  // on a different post, don't show it. This mostly mitigates the effect when
  // a bug makes a link that fails to clear the ?commentId query term from a
  // URL, and also makes it so you can't construct tricky links that make a
  // comment look like a reply to a post that it isn't a reply to.
  if (post && (comment.postId !== post._id)) {
    return null;
  }

  const showReplySorting = comment.shortform && comment.latestChildren.length > 1;

  // NB: classes.root is not in the above styles, but is used by eaTheme
  return (
    <div className={classes.root}>
      <div className={classNames(classes.permalinkLabel, classes.labelWithSorting)}>
        <span>Comment Permalink</span>
        {showReplySorting && <span>
          Replies sorted by <InlineSelect
            options={replySortOptions}
            selected={replySortOption}
            handleSelect={(option: ReplySortOption) => setReplySortOption(option)}
          />
        </span>}
      </div>
      <div>
        <NarrationCommentPlaceContext value="permalinkWidget">
          {post ? (
            <CommentOnPostWithReplies
              key={comment._id}
              post={post}
              comment={comment}
              treeOptions={treeOptions}
              forceUnTruncated
              forceUnCollapsed
            />
          ) : (
            <CommentWithReplies
              key={comment._id}
              comment={comment}
              treeOptions={treeOptions}
              forceUnTruncated
              forceUnCollapsed
              initialMaxChildren={5}
            />
          )}
        </NarrationCommentPlaceContext>
        <div className={classes.seeInContext}>
          <SeeInContextLink comment={comment} />
        </div>
      </div>
      <div className={classes.dividerMargins}>
        <Divider />
      </div>
    </div>
  );
}

export default CommentPermalink;



