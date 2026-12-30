import React, { useState } from "react";
import { AnalyticsContext, useTracking } from "../../lib/analyticsEvents";
import { userIsAdmin } from "@/lib/vulcan-users/permissions";
import { useCurrentUser } from "../common/withUser";
import classNames from "classnames";
import { postGetPageUrl } from "@/lib/collections/posts/helpers";
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";
import CommentsMenu from "../dropdowns/comments/CommentsMenu";
import CommentsItemDate from "../comments/CommentsItem/CommentsItemDate";
import UsersNameWithModal from "./UsersNameWithModal";
import UltraFeedCommentActions from "./UltraFeedCommentActions";
import SubdirectoryArrowLeft from "@/lib/vendor/@material-ui/icons/src/SubdirectoryArrowLeft";
import LWTooltip from "../common/LWTooltip";
import ForumIcon from "../common/ForumIcon";
import DebateIcon from "@/lib/vendor/@material-ui/icons/src/Forum";
import { FeedCommentMetaInfo } from "./ultraFeedTypes";
import UltraFeedMetaInfoPill from "./UltraFeedMetaInfoPill";
import { useUltraFeedContext } from "./UltraFeedContextProvider";
import { Link } from "@/lib/reactRouterWrapper";
import { metaNoticeClassName } from "../comments/CommentsItem/metaNoticeStyles";
import { getReviewLink } from "@/lib/reviewUtils";

// Component for displaying the appropriate icon based on comment context
const CommentContextIcon = ({
  comment,
  post,
  isTopLevelComment,
  postInitiallyExpanded,
  parentAuthorName,
  onReplyIconClick,
  onPostTitleHighlight,
}: {
  comment: UltraFeedComment,
  post: PostsListWithVotes | null,
  isTopLevelComment: boolean,
  postInitiallyExpanded: boolean,
  parentAuthorName?: string | null,
  onReplyIconClick?: () => void,
  onPostTitleHighlight?: (iconType: 'shortform' | 'debate') => void,
}) => {
  const { captureEvent } = useTracking();
  
  const handleReplyIconClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    captureEvent("ultraFeedReplyArrowClicked");
    if (onReplyIconClick) {
      onReplyIconClick();
    }
  };

  const handlePostTitleHighlight = (event: React.MouseEvent, iconType: 'shortform' | 'debate') => {
    event.stopPropagation();
    captureEvent(iconType === 'shortform' ? "ultraFeedShortformIconClicked" : "ultraFeedDebateIconClicked");
    
    if (onPostTitleHighlight) {
      onPostTitleHighlight(iconType);
    }
  };

  if (!post) {
    return null;
  }

  // Show reply arrow for non-top-level comments or when post is initially expanded
  if (!isTopLevelComment || postInitiallyExpanded) {
    const isReplyingToPost = isTopLevelComment;
    const tooltip = isReplyingToPost
      ? `Replying to ${post.title}`
      : `Replying to ${parentAuthorName ?? 'parent comment'}`;
    
    return (
      <LWTooltip title={tooltip} placement="top">
        <SubdirectoryArrowLeft 
          className={classNames(
            "mr-1 -ml-0.5 rotate-90 text-[14px]",
            !!onReplyIconClick && "cursor-pointer hover:opacity-70",
          )}
          onClick={handleReplyIconClick}
        />
      </LWTooltip>
    );
  } else if (isTopLevelComment) {
    if (comment.shortform) {
      return (
        <LWTooltip title={post.title} placement="top">
          <div 
            className="relative bottom-0 cursor-pointer hover:opacity-70"
            onClick={(event) => handlePostTitleHighlight(event, 'shortform')}
          >
            <ForumIcon icon="Shortform" className="relative top-0.5 mr-2 -ml-0.5 cursor-pointer text-grey-600 [--icon-size:13px] max-md:bottom-2.5" />
          </div>
        </LWTooltip>
      );
    } else {
      return (
        <LWTooltip title={`Replying to ${post.title}`} placement="top">
          <div 
            className="relative bottom-0 flex cursor-pointer items-center hover:opacity-70"
            onClick={(event) => handlePostTitleHighlight(event, 'debate')}
          >
            <DebateIcon className="relative top-0.5 mr-1.5 -ml-0.5 size-4 cursor-pointer text-grey-500" />
          </div>
        </LWTooltip>
      );
    }
  }
};

const ReplyingToTitle = ({comment, position, enabled, onPostTitleClick, highlighted}: {
  comment: UltraFeedComment,
  position: 'metarow' | 'above',
  enabled?: boolean,
  onPostTitleClick?: () => void,
  highlighted?: boolean,
}) => {
  const { post } = comment;

  const handleTitleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) {
      if (onPostTitleClick) {
        event.preventDefault();
        onPostTitleClick();
      }
    }
  };

  if (!enabled || !post || post.shortform) {
    return null;
  }
  return (
    <div 
      className={classNames(
        position === 'metarow' && "relative mr-2 ml-auto line-clamp-1 max-w-[70%] cursor-pointer rounded-[4px] px-2 py-0.5 break-all transition-[background-color] max-md:mr-5 max-md:hidden",
        position === 'above' && "mr-4 mb-2 line-clamp-2 hidden cursor-pointer rounded-[4px] px-0 py-1 text-[1.3rem] leading-[19.8px] text-dim italic transition-[background-color] max-md:inline",
        highlighted ? "bg-primary-main/23 transition-none" : "bg-transparent duration-1500 ease-out",
      )}
    >
      <PostsTooltip postId={post._id} placement="top" As="span">
        {position === 'above' && <span className="mr-1">Replying to</span>}
          <a
            href={postGetPageUrl(post)}
            onClick={handleTitleClick}
            className="text-primary-main"
          >
            {post.title}
          </a>
      </PostsTooltip>
    </div>
  )
}

const UltraFeedCommentsItemMeta = ({
  comment,
  metaInfo,
  setShowEdit,
  hideDate,
  hideActionsMenu,
  showPostTitle,
  postInitiallyExpanded = false,
  onPostTitleClick,
  parentAuthorName,
  onReplyIconClick,
  onSeeLess,
  isSeeLessMode,
}: {
  comment: UltraFeedComment,
  metaInfo: FeedCommentMetaInfo, 
  setShowEdit?: () => void,
  hideDate?: boolean,
  hideActionsMenu?: boolean,
  showPostTitle?: boolean,
  postInitiallyExpanded?: boolean,
  onPostTitleClick?: () => void,
  parentAuthorName?: string | null,
  onReplyIconClick?: () => void,
  onSeeLess?: () => void,
  isSeeLessMode?: boolean,
}) => {
  const currentUser = useCurrentUser();
  const [postTitleHighlighted, setPostTitleHighlighted] = useState(false);
  const { post } = comment;
  const { feedType } = useUltraFeedContext();

  if (!post) {
    return null;
  }

  const moderatorCommentAnnotation = comment.hideModeratorHat ? "Moderator Comment (Invisible)" : "Moderator Comment";
  const showModeratorCommentAnnotation = comment.moderatorHat && (!comment.hideModeratorHat || userIsAdmin(currentUser));

  const isTopLevelComment = !comment.parentCommentId;
  const isRead = !!metaInfo.lastViewed || !!metaInfo.lastInteracted;
  
  const isSubscribedFeed = feedType === 'following';
  const isFromSubscribedAuthor = !!metaInfo.fromSubscribedUser;
  
  const handlePostTitleHighlight = (iconType: 'shortform' | 'debate') => {
    setPostTitleHighlighted(true);
    // Remove highlight after a short delay
    setTimeout(() => {
      setPostTitleHighlighted(false);
    }, 100);
  };

  return (
    <div className="relative flex flex-col flex-wrap items-baseline justify-between text-[15.08px] text-ultra-feed-dim! [&_a]:hover:text-grey-alpha/30! [&_a]:hover:no-underline [&_a]:active:text-grey-alpha/30! [&_a]:active:no-underline">
      <div className="absolute -top-0.5 -right-5 z-10 py-1 pr-2.5 pl-1 opacity-70 max-md:-right-2 max-md:mr-0 max-md:p-1">
        {!hideActionsMenu && setShowEdit && post &&
          <AnalyticsContext pageElementContext="tripleDotMenu">
            <CommentsMenu
              comment={comment}
              post={post}
              showEdit={setShowEdit}
              onSeeLess={onSeeLess}
              isSeeLessMode={isSeeLessMode}
              ActionsComponent={UltraFeedCommentActions}
              commentMetaInfo={metaInfo}
            />
          </AnalyticsContext>
        }
      </div>
      <ReplyingToTitle enabled={showPostTitle} position="above" comment={comment} onPostTitleClick={onPostTitleClick} highlighted={postTitleHighlighted} />
      <div className="relative flex w-full flex-nowrap items-baseline pr-4 max-md:pr-5">
        <CommentContextIcon
          comment={comment}
          post={post}
          isTopLevelComment={isTopLevelComment}
          postInitiallyExpanded={postInitiallyExpanded}
          parentAuthorName={parentAuthorName}
          onReplyIconClick={onReplyIconClick}
          onPostTitleHighlight={handlePostTitleHighlight}
        />
        <UsersNameWithModal
          user={comment.user ?? undefined}
          className="mr-2 font-semibold text-nowrap text-primary"
          tooltipPlacement="bottom-start"
          showSubscribedIcon={isSubscribedFeed && isFromSubscribedAuthor}
        />
        {!hideDate && post && <span>
          <CommentsItemDate comment={comment} post={post} className="mr-3! text-[15.08px]"/>
        </span>}
        {comment.reviewingForReview &&
          <Link
            to={getReviewLink(comment.reviewingForReview)}
            className={classNames("mr-2 [font-size:inherit]! whitespace-nowrap", metaNoticeClassName)}
          >
            {`Review for ${comment.reviewingForReview} Review`}
          </Link>
        }
        {post.shortform && isTopLevelComment && <UltraFeedMetaInfoPill type="quickTake" readStyles={isRead} />}
        {showModeratorCommentAnnotation &&
          <span className="mr-3 whitespace-nowrap">
            {moderatorCommentAnnotation}
          </span>
        }
        <ReplyingToTitle enabled={showPostTitle} position="metarow" comment={comment} onPostTitleClick={onPostTitleClick} highlighted={postTitleHighlighted} />
      </div>
    </div>
  );
};

export default UltraFeedCommentsItemMeta;


 
