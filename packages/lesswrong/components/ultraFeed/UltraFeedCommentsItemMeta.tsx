import React from "react";
import { AnalyticsContext, useTracking } from "../../lib/analyticsEvents";
import { userIsAdmin } from "@/lib/vulcan-users/permissions";
import { useCurrentUser } from "../common/withUser";
import { defineStyles, useStyles } from "../hooks/useStyles";
import classNames from "classnames";
import { postGetPageUrl } from "@/lib/collections/posts/helpers";
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";
import CommentsMenu from "../dropdowns/comments/CommentsMenu";
import CommentsItemDate from "../comments/CommentsItem/CommentsItemDate";
import UsersNameWithModal from "./UsersNameWithModal";
import UltraFeedCommentActions from "./UltraFeedCommentActions";
import SubdirectoryArrowLeft from "@/lib/vendor/@material-ui/icons/src/SubdirectoryArrowLeft";
import LWTooltip from "../common/LWTooltip";
import { FeedCommentMetaInfo } from "./ultraFeedTypes";
import UltraFeedMetaInfoPill from "./UltraFeedMetaInfoPill";
import { useUltraFeedContext } from "./UltraFeedContextProvider";
import { Link } from "@/lib/reactRouterWrapper";
import { metaNoticeStyles } from "../comments/CommentsItem/metaNoticeStyles";
import { getReviewLink } from "@/lib/reviewUtils";
import { breakpoints } from "@/lib/breakpoints";

const styles = defineStyles("UltraFeedCommentsItemMeta", (theme: ThemeType) => ({
  root: {
    position: "relative",
    display: "flex",
    flexDirection: 'column',
    rowGap: 6,
    color: `${theme.palette.ultraFeed.dim} !important`,
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: theme.typography.body2.fontSize,
    "& a:hover, & a:active": {
      textDecoration: "none",
      color: `${theme.palette.linkHover.dim} !important`,
    },
  },
  metaRow: {
    display: 'flex',
    flexWrap: 'nowrap',
    alignItems: 'baseline',
    position: 'relative',
    width: '100%',
    paddingRight: 20,
  },
  tripleDotMenu: {
    opacity: 0.5,
    position: 'absolute',
    right: -16,
    top: -4,
    zIndex: 10,
    padding: 4,
    '&:hover': {
      opacity: 1,
    },
  },
  username: {
    marginRight: 8,
    textWrap: "nowrap",
    fontWeight: 600,
    color: `${theme.palette.text.primary} !important`,
  },
  quickTakeUsername: {
    fontSize: '1.15rem',
  },
  moderatorHat: {
    marginRight: 12,
    whiteSpace: "nowrap",
  },
  metaNotice: {
    ...metaNoticeStyles(theme),
  },
  reviewForNotice: {
    marginRight: 8,
    fontSize: "inherit",
    whiteSpace: 'nowrap',
  },
  date: {
    marginRight: 12,
    fontSize: theme.typography.body2.fontSize,
    [breakpoints.down('sm')]: {
      ...theme.typography.ultraFeedMobileStyle,
    },
  },
  kickerRow: {
    display: 'flex',
    alignItems: 'baseline',
    columnGap: 8,
    paddingRight: 20,
    minWidth: 0,
  },
  kicker: {
    position: 'relative',
    top: -1,
    flexShrink: 0,
  },
  contextTitle: {
    minWidth: 0,
    overflow: "hidden",
    display: "-webkit-box",
    "-webkit-box-orient": "vertical",
    "-webkit-line-clamp": 2,
    fontFamily: theme.palette.fonts.serifStack,
    fontSize: '1.2rem',
    lineHeight: 1.25,
    "& a": {
      color: theme.palette.text.normal,
      cursor: 'pointer',
    },
  },
  replyingToIcon: {
    fontSize: 14,
    transform: "rotate(90deg)",
    marginRight: 4,
    marginLeft: -2,
    alignSelf: 'center',
  },
  replyingToIconClickable: {
    cursor: "pointer",
    "&:hover": {
      opacity: 0.7,
    },
  },
}));

const ReplyingToIcon = ({ parentAuthorName, onReplyIconClick }: {
  parentAuthorName?: string | null,
  onReplyIconClick?: () => void,
}) => {
  const classes = useStyles(styles);
  const { captureEvent } = useTracking();

  const handleReplyIconClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    captureEvent("ultraFeedReplyArrowClicked");
    onReplyIconClick?.();
  };

  return (
    <LWTooltip title={`Replying to ${parentAuthorName ?? 'parent comment'}`} placement="top">
      <SubdirectoryArrowLeft
        className={classNames(classes.replyingToIcon, {
          [classes.replyingToIconClickable]: !!onReplyIconClick
        })}
        onClick={handleReplyIconClick}
      />
    </LWTooltip>
  );
};

const CommentContextKicker = ({ comment, post, showPostTitle, onPostTitleClick }: {
  comment: UltraFeedComment,
  post: PostsListWithVotes,
  showPostTitle?: boolean,
  onPostTitleClick?: () => void,
}) => {
  const classes = useStyles(styles);

  const handleTitleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const isPlainLeftClick = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
    if (isPlainLeftClick && onPostTitleClick) {
      event.preventDefault();
      onPostTitleClick();
    }
  };

  if (post.shortform) {
    if (comment.parentCommentId) {
      return null;
    }
    return (
      <div className={classes.kickerRow}>
        <UltraFeedMetaInfoPill type="quickTake" className={classes.kicker} />
      </div>
    );
  }

  if (!showPostTitle) {
    return null;
  }

  return (
    <div className={classes.kickerRow}>
      <UltraFeedMetaInfoPill type="comment" className={classes.kicker} />
      <span className={classes.contextTitle}>
        <PostsTooltip postId={post._id} placement="top" As="span">
          <a href={postGetPageUrl(post)} onClick={handleTitleClick}>
            {post.title}
          </a>
        </PostsTooltip>
      </span>
    </div>
  );
};

const UltraFeedCommentsItemMeta = ({
  comment,
  metaInfo,
  setShowEdit,
  hideDate,
  hideActionsMenu,
  showPostTitle,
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
  onPostTitleClick?: () => void,
  parentAuthorName?: string | null,
  onReplyIconClick?: () => void,
  onSeeLess?: () => void,
  isSeeLessMode?: boolean,
}) => {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const { post } = comment;
  const { feedType } = useUltraFeedContext();

  if (!post) {
    return null;
  }

  const moderatorCommentAnnotation = comment.hideModeratorHat ? "Moderator Comment (Invisible)" : "Moderator Comment";
  const showModeratorCommentAnnotation = comment.moderatorHat && (!comment.hideModeratorHat || userIsAdmin(currentUser));

  const isTopLevelComment = !comment.parentCommentId;
  const isQuickTake = !!post.shortform && isTopLevelComment;
  
  const isSubscribedFeed = feedType === 'following';
  const isFromSubscribedAuthor = !!metaInfo.fromSubscribedUser;

  return (
    <div className={classes.root}>
      <div className={classes.tripleDotMenu}>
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
      <CommentContextKicker comment={comment} post={post} showPostTitle={showPostTitle} onPostTitleClick={onPostTitleClick} />
      <div className={classes.metaRow}>
        {!isTopLevelComment && <ReplyingToIcon parentAuthorName={parentAuthorName} onReplyIconClick={onReplyIconClick} />}
        <UsersNameWithModal
          user={comment.user ?? undefined}
          className={classNames(classes.username, { [classes.quickTakeUsername]: isQuickTake })}
          tooltipPlacement="bottom-start"
          showSubscribedIcon={isSubscribedFeed && isFromSubscribedAuthor}
        />
        {!hideDate && post && <CommentsItemDate comment={comment} post={post} className={classes.date}/>}
        {comment.reviewingForReview &&
          <Link
            to={getReviewLink(comment.reviewingForReview)}
            className={classNames(classes.metaNotice, classes.reviewForNotice)}
          >
            {`Review for ${comment.reviewingForReview} Review`}
          </Link>
        }
        {showModeratorCommentAnnotation &&
          <span className={classes.moderatorHat}>
            {moderatorCommentAnnotation}
          </span>
        }
      </div>
    </div>
  );
};

export default UltraFeedCommentsItemMeta;
