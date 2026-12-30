import { useForumType } from '@/components/hooks/useForumType';
import React, { useCallback } from "react";
import { useHover } from "../common/withHover";
import { isMobile } from "../../lib/utils/isMobile";
import { postGetPageUrl } from "../../lib/collections/posts/helpers";
import classNames from "classnames";
import ForumIcon from "../common/ForumIcon";
import LWPopper from "../common/LWPopper";
import CommentPool from "../comments/CommentPool/CommentPool";
import { truncatedInitialStates } from "../comments/CommentPool/standardInitialStates";
import CommentsItemMeta from "../comments/CommentsItem/CommentsItemMeta";
import CommentBottomCaveats from "../comments/CommentsItem/CommentBottomCaveats";
import { userGetDisplayName } from "@/lib/collections/users/helpers";
import { useCommentBodyClassName } from '@/components/common/ContentStyles';

const LWQuickTakesCollapsedListItem = ({quickTake, setExpanded, linesToDisplay=2}: {
  quickTake: FrontpageShortformComments,
  setExpanded: (expanded: boolean) => void,
  linesToDisplay?: number,
}) => {
  const { forumType } = useForumType();
  const commentBodyClassName = useCommentBodyClassName();
  const {eventHandlers, hover, anchorEl} = useHover({
    eventProps: {
      pageElementContext: "shortformItemTooltip",
      commentId: quickTake._id,
    },
  });

  const expand = useCallback(() => {
    setExpanded(true);
  }, [setExpanded]);

  const commentCount = quickTake.descendentCount ?? 0;
  const commentsAreClickable = commentCount > 0;
  const displayHoverOver = hover && (quickTake.baseScore ?? 0) > -5 && !isMobile();

  const commentsUrl = quickTake.post
    ? `${postGetPageUrl(quickTake.post)}#${quickTake._id}`
    : undefined;

  const setShowEdit = useCallback(() => {
    if (commentsUrl) {
      window.location.href = commentsUrl;
    }
  }, [commentsUrl]);

  const onClickComments = useCallback(() => {
    if (commentsAreClickable) {
      expand();
      // Clicking also expands the item - setTimeout allows us to make sure
      // this runs _after_ the expansion is already complete
      setTimeout(() => {
        const {_id} = quickTake;
        const children = document.getElementById(_id)?.querySelector('.comments-children');
        children?.scrollIntoView({
          behavior: "smooth",
          block: "center",
          inline: "nearest",
        });
      }, 0);
    }
  }, [expand, commentsAreClickable, quickTake]);

  const commentCountIcon = (
    <div
      onClick={onClickComments}
      className={classNames(
        "flex items-center gap-0.5 text-grey-600 max-sm:hidden [&_svg]:h-4",
        commentsAreClickable && "cursor-pointer hover:text-grey-1000",
      )}
    >
      <ForumIcon icon="Comment" />
      <span className="-mt-0.5 mr-1 text-[13px]">
        {commentCount}
      </span>
    </div>
  );

  const commenterNames = Array.from(new Set(
    quickTake.latestChildren?.map((c: FrontpageShortformComments) => userGetDisplayName(c.user, forumType)).filter((name: string) => !!name && name !== userGetDisplayName(quickTake.user, forumType))
  ));

  const commentersElement = commenterNames.length > 0 && (
    <span className="mb-0.5 text-grey-500 max-md:hidden">
      {commenterNames.slice(0, 2).join(', ')}
      {commenterNames.length > 2 && `, and ${commenterNames.length - 2} more`}
    </span>
  );

  const tooltip = (
    <LWPopper
      open={displayHoverOver}
      anchorEl={anchorEl}
      placement="bottom-end"
      clickable={false}
    >
      <div className="w-[400px] bg-panel-banner-ad-translucent-deep shadow-lw-card">
        <CommentPool
          comments={[quickTake]}
          treeOptions={{
            post: quickTake.post || undefined,
            hideActionsMenu: true,
            hideReply: true,
          }}
          getInitialStates={truncatedInitialStates}
          hoverPreview />
      </div>
    </LWPopper>
  );

  const body = (
    <div className="cursor-pointer" onClick={expand} {...eventHandlers}>
      <div className={classNames(
        "relative [display:-webkit-box] overflow-hidden text-grey-1000 [-webkit-box-orient:vertical]",
        commentBodyClassName,
      )} style={{WebkitLineClamp: linesToDisplay}}>
        {quickTake.contents?.multiLinePreview}
      </div>
    </div>
  );

  return (
    <div
      className="rounded-sm border-none bg-panel-banner-ad-translucent-medium px-3 pb-2.5 text-grey-1000 type-content-numerals backdrop-filter-none dark:backdrop-blur-[8px] hover:[&_.CommentsItemMeta-menu]:opacity-100"
    >
      <CommentsItemMeta
        {...{
          treeOptions: {
            post: quickTake.post ?? undefined,
            showCollapseButtons: false,
            onToggleCollapsed: () => setExpanded(true),
          },
          comment: quickTake,
          showCommentTitle: false,
          collapsed: false,
          toggleCollapse: () => setExpanded(true),
          setShowEdit,
          rightSectionElements: <div className="flex items-center gap-2 text-[13px]">
            {commentersElement}
            {commentCountIcon}
          </div>
        }}
      />
      {body}
      <CommentBottomCaveats comment={quickTake} />
      {tooltip}
    </div>
  );
}

export default LWQuickTakesCollapsedListItem;
