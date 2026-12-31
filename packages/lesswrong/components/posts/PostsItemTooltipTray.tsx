import React from 'react';
import classNames from 'classnames';
import { TooltipSlot, type TooltipPlacement } from '../common/TooltipGroup';

export const postsItemTooltipPlacements = {
  karma: { relativeTo: "group", placement: "bottom-start" },
  date: { slot: "date" },
  user: { slot: "user" },
  post: { slot: "post" },
} satisfies Record<string, TooltipPlacement>;

/**
 * The layout of the tooltips that are positioned relative to a posts item as
 * a whole. The date tooltip goes in the bottom-end corner, above the post
 * card. The user card goes near the bottom-start corner if there is room for
 * it beside the post card, and otherwise is merged into the top of the post
 * card.
 *
 * They fit side by side from 764px: the user card's 8px margin and 350px width
 * (see LWUserTooltipContent), a gap of at least 6px, and the post card's 400px
 * (see LWPostsPreviewTooltip).
 */
const PostsItemTooltipTray = () => {
  return <div className={classNames(
    "grid grid-cols-[auto_auto] items-start justify-between [grid-template-areas:'user_date'_'user_post'] @max-[764px]:grid-cols-[min(100%,400px)] @max-[764px]:grid-rows-[auto_auto] @max-[764px]:justify-end @max-[764px]:[grid-template-areas:'date'_'cards']",
    // The user card spans both rows. Giving its extra height to the second
    // row keeps a tall user card from pushing the post card down.
    "grid-rows-[auto_1fr]",
  )}>
    <TooltipSlot name={postsItemTooltipPlacements.date.slot} className="justify-self-end [grid-area:date]" />
    <div className="contents @max-[764px]:block @max-[764px]:bg-panel-default @max-[764px]:shadow-lw-card @max-[764px]:[grid-area:cards] @max-[764px]:[&_.LWPostsPreviewTooltip-root]:w-auto @max-[764px]:[&_.LWPostsPreviewTooltip-root]:shadow-none @max-[764px]:[&_.LWUserTooltipContent-root]:w-auto @max-[764px]:[&_.LWUserTooltipContent-root]:shadow-none">
      <TooltipSlot name={postsItemTooltipPlacements.user.slot} className="PostsItemTooltipTray-user [grid-area:user] @min-[764px]:ml-2 @min-[764px]:[&_.LWUserTooltipContent-root]:shadow-lw-card" />
      <TooltipSlot name={postsItemTooltipPlacements.post.slot} className="[grid-area:post] @max-[764px]:[.PostsItemTooltipTray-user:not(:empty)+&]:not-empty:border-t @max-[764px]:[.PostsItemTooltipTray-user:not(:empty)+&]:not-empty:border-grey-alpha/10" />
    </div>
  </div>;
};

export default PostsItemTooltipTray;
