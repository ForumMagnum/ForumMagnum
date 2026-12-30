import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { commentIsHiddenPendingReview } from '../../lib/collections/comments/helpers';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import Loading from "../vulcan-core/Loading";
import Divider from "../common/Divider";
import CommentOnPostWithReplies from "./CommentOnPostWithReplies";
import CommentWithReplies from "./CommentWithReplies";
import SeeInContextLink from "./SeeInContextLink";
import { useCurrentUserId, useFilteredCurrentUser } from '../common/withUser';
import { userIsAdminOrMod } from '@/lib/vulcan-users/permissions';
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

const DIVIDER_MARGINS_CLASSES = "CommentPermalink-dividerMargins my-[150px]";
const PERMALINK_LABEL_CLASSES = "mb-4 ml-2.5 text-grey-600 max-lg:mt-4";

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
  const currentUserId = useCurrentUserId();
  const currentUserIsAdminOrMod = useFilteredCurrentUser(userIsAdminOrMod);

  const { data, loading, error, refetch } = useQuery(CommentWithRepliesFragmentQuery, {
    variables: { documentId: documentId },
  });
  const comment = data?.comment?.result;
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
  if (hiddenPendingReview && !isOwnUnreviewedComment && !currentUserIsAdminOrMod) return <div className="CommentPermalink-root mt-16 type-body2 type-content-numerals">
    <div className={PERMALINK_LABEL_CLASSES}>
      Comment Permalink 
      <p>Error: Sorry, this comment is hidden</p>
    </div>
    <div className={DIVIDER_MARGINS_CLASSES}>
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

  // NB: classes.root is not in the above styles, but is used by eaTheme
  return (
    <div className="CommentPermalink-root mt-16 type-body2 type-content-numerals">
      <div className={PERMALINK_LABEL_CLASSES}>Comment Permalink</div>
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
        <div className="mr-2.5 text-right text-lw-tertiary-main">
          <SeeInContextLink comment={comment} />
        </div>
      </div>
      <div className={DIVIDER_MARGINS_CLASSES}>
        <Divider />
      </div>
    </div>
  );
}

export default CommentPermalink;


