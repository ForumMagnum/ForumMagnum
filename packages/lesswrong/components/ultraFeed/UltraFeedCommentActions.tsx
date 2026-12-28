import { useForumType } from '@/components/hooks/useForumType';
import React, { useCallback } from "react";
import DropdownMenu from "../dropdowns/DropdownMenu";
import DropdownItem from "../dropdowns/DropdownItem";
import { commentGetPageUrlFromIds } from "@/lib/collections/comments/helpers";
import { postGetPageUrl } from "@/lib/collections/posts/helpers";
import NotifyMeToggleDropdownItem from "../dropdowns/NotifyMeToggleDropdownItem";
import { userGetDisplayName } from "@/lib/collections/users/helpers";
import EditCommentDropdownItem from "../dropdowns/comments/EditCommentDropdownItem";
import QuickTakeTagsDropdownItem from "../dropdowns/comments/QuickTakeTagsDropdownItem";
import { useCurrentUserId } from "../common/withUser";
import BookmarkDropdownItem from "../dropdowns/posts/BookmarkDropdownItem";
import SeeLessDropdownItem from "../dropdowns/posts/SeeLessDropdownItem";
import ScoreBreakdownDropdownItem from "../dropdowns/ScoreBreakdownDropdownItem";
import { FeedCommentMetaInfo } from "./ultraFeedTypes";

const UltraFeedCommentActions = ({ comment, post, closeMenu, showEdit, onSeeLess, isSeeLessMode, commentMetaInfo }: {
  comment: CommentsListBase,
  post?: PostsMinimumInfo,
  closeMenu?: () => void,
  showEdit: () => void,
  onSeeLess?: () => void,
  isSeeLessMode?: boolean,
  commentMetaInfo?: FeedCommentMetaInfo,
}) => {
  const { forumType } = useForumType();
  const currentUserId = useCurrentUserId();
  const url = comment.postId
    ? `${postGetPageUrl({ _id: comment.postId, slug: post?.slug ?? "" })}#${comment._id}`
    : commentGetPageUrlFromIds({ commentId: comment._id, postId: comment.postId ?? undefined, postSlug: post?.slug, tagSlug: undefined });

  const handleOpenInNewTab = useCallback((ev: React.MouseEvent) => {
    ev.preventDefault();
    window.open(url, "_blank", "noopener,noreferrer");
    closeMenu?.();
  }, [url, closeMenu]);

  const handleCopyLink = useCallback(() => {
    void navigator.clipboard.writeText(window.location.origin + url);
    closeMenu?.();
  }, [url, closeMenu]);

  const handleSeeLess = useCallback(() => {
    onSeeLess?.();
    closeMenu?.();
  }, [onSeeLess, closeMenu]);

  const isOwnComment = currentUserId && (comment.userId === currentUserId);

  return (
    <DropdownMenu>
      {!isOwnComment &&
        <NotifyMeToggleDropdownItem
          document={comment.user}
          title={`Follow ${userGetDisplayName(comment.user, forumType)}`}
          subscriptionType="newActivityForFeed"
        />}
      {commentMetaInfo?.rankingMetadata && <ScoreBreakdownDropdownItem
        metadata={commentMetaInfo.rankingMetadata}
        sources={commentMetaInfo.sources}
        commentMetaInfo={commentMetaInfo}
      />}
      <NotifyMeToggleDropdownItem
        document={comment}
        title="Subscribe to replies"
        subscriptionType="newReplies"
      />
      {onSeeLess && <SeeLessDropdownItem onSeeLess={handleSeeLess} isSeeLessMode={isSeeLessMode} />}
      <BookmarkDropdownItem documentId={comment._id} collectionName="Comments" />
      <DropdownItem
        title="Open in new tab"
        icon="ArrowRight"
        onClick={handleOpenInNewTab}
      />
      <DropdownItem
        title="Copy link"
        icon="Link"
        onClick={handleCopyLink}
      />
      <EditCommentDropdownItem comment={comment} showEdit={showEdit} />
      <QuickTakeTagsDropdownItem comment={comment} />
    </DropdownMenu>
  );
};

export default UltraFeedCommentActions; 
