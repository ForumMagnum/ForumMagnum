import { useForumType } from '@/components/hooks/useForumType';
import React from "react";
import classNames from "classnames";
import { Link } from "../../../lib/reactRouterWrapper";
import { commentPermalinkStyleSetting } from '@/lib/instanceSettings';
import { userIsPostCoauthor } from "../../../lib/collections/posts/helpers";
import { useCommentLinkState } from "./useCommentLink";
import { userIsAdmin } from "../../../lib/vulcan-users/permissions";
import { useFilteredCurrentUser } from "../../common/withUser";
import { AnalyticsContext } from "../../../lib/analyticsEvents";
import type { CommentTreeOptions } from "../commentTree";
import type { CommentDisplayNode } from "../CommentPool/commentPoolDisplay";
import CommentShortformIcon from "./CommentShortformIcon";
import CommentDiscussionIcon from "./CommentDiscussionIcon";
import ShowParentComment from "../ShowParentComment";
import CommentUserName from "./CommentUserName";
import CommentsItemDate from "./CommentsItemDate";
import SmallSideVote from "../../votes/SmallSideVote";
import CommentOutdatedWarning from "./CommentOutdatedWarning";
import CommentsMenu from "../../dropdowns/comments/CommentsMenu";
import UserCommentMarkers from "../../users/UserCommentMarkers";
import { metaNoticeClassName } from "./metaNoticeStyles";
import { getReviewLink } from "@/lib/reviewUtils";

const COLLAPSE_CLASSES = "mr-[5px] flex pb-0.5 align-middle text-[0.8rem] leading-[1rem] opacity-80 print:hidden [&_span]:font-[family-name:monospace]";

export const CommentsItemMeta = ({
  treeOptions,
  comment,
  showCommentTitle,
  parentToggle = null,
  toggleParent,
  scrollIntoView,
  setSingleLine,
  collapsed,
  toggleCollapse,
  setShowEdit,
  rightSectionElements,
}: {
  treeOptions: CommentTreeOptions,
  comment: CommentsList|CommentsListWithParentMetadata,
  showCommentTitle: boolean,
  parentToggle?: CommentDisplayNode["parentToggle"],
  toggleParent?: () => void,
  scrollIntoView?: () => void,
  setSingleLine?: (singleLine: boolean) => void,
  collapsed?: boolean,
  toggleCollapse?: () => void,
  setShowEdit: () => void,
  rightSectionElements?: React.ReactNode,
}) => {
  const { forumType } = useForumType();
  const currentUserIsAdmin = useFilteredCurrentUser(u => userIsAdmin(u));
  const { scrollToCommentId } = useCommentLinkState();

  const {
    postPage, showCollapseButtons, post, tag, singleLineCollapse, isSideComment,
    hideActionsMenu,
  } = treeOptions;

  const authorIsPostAuthor = post &&
    (post.userId === comment.userId || userIsPostCoauthor(comment.user, post));
  const commentIsTopLevelShortform = post?.shortform && !comment.parentCommentId;

  const commentLinkProps = {
    comment,
    post,
    tag,
    scrollIntoView,
    scrollOnClick: postPage,
  };

  /**
   * Show the moderator comment annotation if:
   * 1) it has the moderatorHat
   * 2) the user is either an admin, or the moderatorHat isn't deliberately hidden
   */
  const showModeratorCommentAnnotation = comment.moderatorHat && (
    currentUserIsAdmin
      ? true
      : !comment.hideModeratorHat
    );

  const moderatorCommentAnnotation = comment.hideModeratorHat
    ? "Moderator Comment (Invisible)"
    : "Moderator Comment";

  const reviewingForReview = comment.reviewingForReview;

  // Note: This could be decoupled from `commentPermalinkStyleSetting` without any side effects
  const highlightLinkIcon = commentPermalinkStyleSetting.get(forumType) === 'in-context' && scrollToCommentId === comment._id
  const menuVisible = !hideActionsMenu;

  return (
    <div className={classNames(
      "CommentsItemMeta-root relative mr-5 mb-2 flex flex-wrap gap-y-1.5 pt-[0.6em] text-dim [&_a]:hover:text-grey-alpha/30! [&_a]:hover:no-underline [&_a]:active:text-grey-alpha/30! [&_a]:active:no-underline [&>div]:mr-[5px]",
      isSideComment ? "CommentsItemMeta-sideCommentMeta items-baseline" : "items-center",
    )}>
      {post && <CommentShortformIcon comment={comment} post={post} />}
      {!showCommentTitle && <CommentDiscussionIcon comment={comment} small />}
      {parentToggle && <ShowParentComment active={parentToggle === "hide"} onClick={toggleParent} />}
      {toggleCollapse && (showCollapseButtons || collapsed) &&
        <a className={COLLAPSE_CLASSES} onClick={toggleCollapse}>
          <>[<span className="translate-y-[0.75px]">{collapsed ? "+" : "-"}</span>]</>
        </a>
      }
      {singleLineCollapse && <a className={COLLAPSE_CLASSES} onClick={() =>
        setSingleLine && setSingleLine(true)
      }>
        [<span>{collapsed ? "+" : "-"}</span>]
      </a>}
      <CommentUserName
        comment={comment}
        className="mr-1.5 [.CommentsItemMeta-sideCommentMeta_&]:inline-block [.CommentsItemMeta-sideCommentMeta_&]:shrink [.CommentsItemMeta-sideCommentMeta_&]:grow [.CommentsItemMeta-sideCommentMeta_&]:overflow-x-hidden [.CommentsItemMeta-sideCommentMeta_&]:text-ellipsis [.CommentsItemMeta-sideCommentMeta_&]:whitespace-nowrap"
      />
      {!comment.llmRunId && <UserCommentMarkers
        user={comment.user}
        isPostAuthor={authorIsPostAuthor && !commentIsTopLevelShortform}
        className="mr-1.5"
      />}
      <CommentsItemDate {...commentLinkProps} />
      {showModeratorCommentAnnotation &&
        <span className="mr-2">
          {moderatorCommentAnnotation}
        </span>
      }
      {!comment.debateResponse && !comment.rejected && !comment.draft && <SmallSideVote
        document={comment}
        collectionName="Comments"
      />}

      {post && <CommentOutdatedWarning comment={comment} post={post}/>}

      {comment.nominatedForReview &&
        <Link
          to={`/nominations/${comment.nominatedForReview}`}
          className={metaNoticeClassName}
        >
          {`Nomination for ${comment.nominatedForReview} Review`}
        </Link>
      }

      {comment.reviewingForReview &&
        <Link
          to={getReviewLink(comment.reviewingForReview)}
          className={metaNoticeClassName}
        >
          {`Review for ${reviewingForReview} Review`}
        </Link>
      }

      {(rightSectionElements || menuVisible) && <span className={classNames(
        "flex",
        // When there are extra right-section elements (eg the participants list on
        // collapsed quick takes), keep the section in the flex flow so that it wraps
        // onto its own line rather than overlapping the vote buttons when the row is
        // too narrow.
        rightSectionElements ? "-mr-[26px] ml-auto items-center" : "absolute top-3 -right-[26px]",
      )}>
        {rightSectionElements}
        {menuVisible &&
          <AnalyticsContext pageElementContext="tripleDotMenu">
            <CommentsMenu
              className="CommentsItemMeta-menu opacity-35 print:hidden"
              comment={comment}
              post={post}
              tag={tag}
              showEdit={setShowEdit}
            />
          </AnalyticsContext>
        }
      </span>}
    </div>
  );
}

export default CommentsItemMeta;


