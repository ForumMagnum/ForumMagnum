import React, { useCallback, useState } from "react";
import { Link } from "../../lib/reactRouterWrapper";
import { postGetPageUrl } from "../../lib/collections/posts/helpers";
import { htmlToTextDefault } from "../../lib/htmlToText";
import { useRecordPostView } from "../hooks/useRecordPostView";
import { AnalyticsContext, useTracking } from "../../lib/analyticsEvents";
import classNames from "classnames";
import { useHover } from "../common/withHover";
import { isMobile } from "../../lib/utils/isMobile";
import SubdirectoryArrowLeft from "@/lib/vendor/@material-ui/icons/src/SubdirectoryArrowLeft";
import { commentGetPageUrlFromIds } from "../../lib/collections/comments/helpers";
import LWPopper from "../common/LWPopper";
import { CommentById } from "./CommentById";
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";
import UsersName from "../users/UsersName";
import CommentsItemDate from "./CommentsItem/CommentsItemDate";
import SmallSideVote from "../votes/SmallSideVote";
import CommentBody from "./CommentsItem/CommentBody";
import { useCommentBodyClassName } from '@/components/common/ContentStyles';

const useParentCommentLinkAndTooltip = ({ comment }: {
  comment: CommentsListWithParentMetadata,
}) => {
  const { eventHandlers, hover, anchorEl } = useHover({
    eventProps: {
      pageElementContext: "popularCommentParentTooltip",
      commentId: comment._id,
    },
  });

  if (!comment.parentCommentId) {
    return {};
  }

  const displayHoverOver = hover && !isMobile();

  const parentCommentTooltip = (
    <LWPopper
      open={displayHoverOver}
      anchorEl={anchorEl}
      placement="bottom-start"
      clickable={false}
    >
      <div className="w-[600px]">
        <CommentById
          nestingLevel={1}
          commentId={comment.parentCommentId}
          treeOptions={{
            post: comment.post ?? undefined,
            showCollapseButtons: true,
            hideReply: true,
          }}
          loadChildren={true}
        />
      </div>
    </LWPopper>
  );

  const parentCommentUrl = commentGetPageUrlFromIds({
    postId: comment.post?._id,
    commentId: comment.parentCommentId,
    permalink: false,
  });

  const parentCommentLink = (
    <div className="cursor-pointer pr-2 text-grey-1000" {...eventHandlers}>
      <Link rel="nofollow" to={parentCommentUrl}>
        <SubdirectoryArrowLeft className="rotate-90 text-[12px]" />
      </Link>
    </div>
  );

  return { parentCommentTooltip, parentCommentLink };
};

const PopularCommentPostLink = ({ post }: {
  post: NonNullable<Pick<CommentsListWithParentMetadata, "post">["post"]>,
}) => {
  const { isRead } = useRecordPostView(post);
  return (
    <div className="my-0 inline-block grow overflow-hidden text-[15px] text-ellipsis sm:ml-2 sm:text-right [&_a]:text-primary-main [&_a_u]:no-underline [&_a:active_u]:no-underline [&_a:hover_u]:no-underline">
      <PostsTooltip postId={post._id}>
        <Link
          to={postGetPageUrl(post)}
          className={classNames("whitespace-nowrap", isRead && "text-dim55")}
          eventProps={{intent: 'expandPost'}}
        >
          {post.title}
        </Link>
      </PostsTooltip>
    </div>
  );
};

const LWPopularComment = ({comment}: {
  comment: CommentsListWithParentMetadata,
}) => {
  const commentBodyClassName = useCommentBodyClassName();
  const { captureEvent } = useTracking();

  const [expanded, setExpanded] = useState(false);

  const onClickCallback = useCallback(() => {
    setExpanded(!expanded);
    captureEvent("popularCommentToggleExpanded", { expanded: !expanded });
  }, [expanded, captureEvent]);

  // We have a separate wrapper because we don't want clicking on the expanded comment body to close it again
  const onClickCommentBody = useCallback((_e: React.MouseEvent) => {
    if (!expanded) {
      onClickCallback();
    }
  }, [expanded, onClickCallback]);

  const { parentCommentLink, parentCommentTooltip } = useParentCommentLinkAndTooltip({ comment });

  const username = <UsersName user={comment.user} className="mr-2.5 font-semibold whitespace-nowrap text-primary" />;

  const commentDate = (
    <CommentsItemDate comment={comment} post={comment.post} preventDateFormatting />
  );

  const votingElement = !comment.debateResponse && !comment.rejected && (
    <SmallSideVote
      document={comment}
      collectionName="Comments"
    />
  );

  const postLink = comment.post && (
    <PopularCommentPostLink post={comment.post} />
  );
  
  const commentBody = (
    <div onClick={onClickCommentBody} className={classNames("text-grey-1000", !expanded && "cursor-pointer")}>
      {expanded
        ? <CommentBody comment={comment} className="text-grey-1000" />
        : <div className={classNames("relative line-clamp-2 text-grey-1000", commentBodyClassName)}>
            {htmlToTextDefault(comment.contents?.html ?? undefined)}
          </div>}
    </div>
  );

  return (
    <AnalyticsContext
      pageElementContext="popularComment"
      commentId={comment._id}
      postId={comment.post?._id}
    >
      <div className="flex flex-col rounded-sm border-none bg-panel-banner-ad-translucent-medium px-3.5 py-2.5 text-grey-alpha/50 backdrop-filter-none dark:backdrop-blur-[8px]">
        <div className="flex items-center gap-y-1.5 type-content-numerals max-sm:flex-wrap">
          {parentCommentLink}
          {username}
          {commentDate}
          {votingElement}
          {postLink}
        </div>
        {commentBody}
        {parentCommentTooltip}
      </div>
    </AnalyticsContext>
  );
}

export default LWPopularComment;


