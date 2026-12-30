"use client";
import type { ForumTypeString } from '@/lib/instanceSettings';
import { useForumType } from '@/components/hooks/useForumType';
import React from "react";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { userGetDisplayName } from "@/lib/collections/users/helpers";
import { postGetPageUrl } from "@/lib/collections/posts/helpers";
import classNames from "classnames";
import LWTooltip from "@/components/common/LWTooltip";
import { ExpandedDate } from "@/components/common/FormatDate";
import { useTimezone } from "@/components/common/withTimezone";
import { useCurrentTime } from "@/lib/utils/TimeProvider";
import { Link } from "@/lib/reactRouterWrapper";
import { PROFILE_PAGE_SORT_PANEL_HEADER_CLASSES, PROFILE_PAGE_SORT_PANEL_OPTION_CLASSES, PROFILE_PAGE_EMPTY_STATE_CONTAINER_CLASSES, PROFILE_PAGE_EMPTY_STATE_DESCRIPTION_CLASSES, PROFILE_PAGE_EMPTY_STATE_IMAGE_CLASSES, PROFILE_PAGE_ARTICLE_LINK_CLASSES, TabPanel } from "./profileStyles";
import LoadMore from "@/components/common/LoadMore";
import { cssUrl, formatReadableDate, getListPostImageUrl, getPostSummary } from "./userProfilePageUtil";
import { gql } from "@/lib/generated/gql-codegen";
import { z } from "zod";

const ProfilePostsQuery = gql(`
  query ProfilePostsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {
    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...UserProfilePost
      }
      totalCount
    }
  }
  fragment UserProfilePost on Post {
    ...PostsMinimumInfo
    baseScore postedAt hideAuthor
    user { _id displayName }
    coauthors { _id displayName }
    contentsExcerpt { _id plaintextDescription }
  }
`);

const INITIAL_POSTS_TO_SHOW = 7;
export const allPostsTabSortingModeSchema = z.enum(["new", "top", "topInflation", "recentComments", "old", "magic"]);
export type AllPostsTabSortingMode = z.infer<typeof allPostsTabSortingModeSchema>;

export const profilePageAllPostsTabSettingsSchema = z.object({
  sortBy: allPostsTabSortingModeSchema,
});
export type ProfilePageAllPostsTabSettings = z.infer<typeof profilePageAllPostsTabSettingsSchema>;

export const defaultProfilePageAllPostsTabSettings: ProfilePageAllPostsTabSettings = {
  sortBy: "new",
};

const formatAuthorNames = (names: string[]) => {
  if (names.length <= 2) {
    return names.join(" and ");
  }

  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
};

const getProfilePostAuthorLine = (post: UserProfilePost, forumType: ForumTypeString) => {
  const primaryAuthorName = (!post.user || post.hideAuthor) ? "Deleted user" : userGetDisplayName(post.user, forumType);
  const coauthorNames = (post.coauthors ?? []).map(user => userGetDisplayName(user, forumType)).filter(Boolean);
  const authorNames = [primaryAuthorName, ...coauthorNames].filter(Boolean);

  return formatAuthorNames(authorNames);
};

export function ProfilePageAllPostsTabSettingsForm({
  settings,
  onChange,
}: {
  settings: ProfilePageAllPostsTabSettings,
  onChange: (settings: ProfilePageAllPostsTabSettings) => void,
}) {
  return <div className="flex flex-col gap-0.5">
    <div className={PROFILE_PAGE_SORT_PANEL_HEADER_CLASSES}>Sorted by:</div>
    <button
      className={classNames(
        PROFILE_PAGE_SORT_PANEL_OPTION_CLASSES,
        settings.sortBy === "new" ? "text-normal" : "text-dim40",
      )}
      onClick={() => onChange({ sortBy: "new" })}
      type="button"
    >
      New
    </button>
    <button
      className={classNames(
        PROFILE_PAGE_SORT_PANEL_OPTION_CLASSES,
        settings.sortBy === "old" ? "text-normal" : "text-dim40",
      )}
      onClick={() => onChange({ sortBy: "old" })}
      type="button"
    >
      Old
    </button>
    <button
      className={classNames(
        PROFILE_PAGE_SORT_PANEL_OPTION_CLASSES,
        settings.sortBy === "magic" ? "text-normal" : "text-dim40",
      )}
      onClick={() => onChange({ sortBy: "magic" })}
      type="button"
    >
      Magic (New & Upvoted)
    </button>
    <button
      className={classNames(
        PROFILE_PAGE_SORT_PANEL_OPTION_CLASSES,
        settings.sortBy === "top" ? "text-normal" : "text-dim40",
      )}
      onClick={() => onChange({ sortBy: "top" })}
      type="button"
    >
      Top
    </button>
    <button
      className={classNames(
        PROFILE_PAGE_SORT_PANEL_OPTION_CLASSES,
        settings.sortBy === "topInflation" ? "text-normal" : "text-dim40",
      )}
      onClick={() => onChange({ sortBy: "topInflation" })}
      type="button"
    >
      Top (Inflation Adjusted)
    </button>
    <button
      className={classNames(
        PROFILE_PAGE_SORT_PANEL_OPTION_CLASSES,
        settings.sortBy === "recentComments" ? "text-normal" : "text-dim40",
      )}
      onClick={() => onChange({ sortBy: "recentComments" })}
      type="button"
    >
      Recent Comments
    </button>
  </div>;
}

export function ProfilePageAllPostsTabContents({user, settings}: {
  user: UsersProfile
  settings: ProfilePageAllPostsTabSettings
}) {
  const { forumType } = useForumType();
  const { timezone } = useTimezone();
  const now = useCurrentTime();
  const userId = user._id;

  const { data: recentPostsData, loading: recentPostsLoading, loadMoreProps } = useQueryWithLoadMore(ProfilePostsQuery, {
    skip: !userId,
    variables: {
      selector: userId ? { userPosts: { userId, sortedBy: settings.sortBy, excludeEvents: true, authorIsUnreviewed: null } } : undefined,
      limit: INITIAL_POSTS_TO_SHOW,
      enableTotal: true,
    },
    itemsPerPage: INITIAL_POSTS_TO_SHOW,
    fetchPolicy: "cache-and-network",
  });
  const recentPosts = recentPostsData?.posts?.results ?? [];
  const hasPosts = user.postCount + user.coauthoredPostCount > 0;

  return <TabPanel className="flex flex-col gap-2 pt-3 max-[631px]:w-full">
    {!hasPosts && !recentPostsLoading && (
      <div className={PROFILE_PAGE_EMPTY_STATE_CONTAINER_CLASSES}>
        <p className={PROFILE_PAGE_EMPTY_STATE_DESCRIPTION_CLASSES}>{userGetDisplayName(user, forumType)} has not written or coauthored any posts yet.</p>
        <div className={PROFILE_PAGE_EMPTY_STATE_IMAGE_CLASSES}>
          <img src="/profile-placeholder-2.png" alt="" />
        </div>
      </div>
    )}
    {recentPosts.map((post) => {
      const summary = getPostSummary(post);
      const imageUrl = getListPostImageUrl(post);
      const hasListImage = !!imageUrl;
      const isCoauthoredOnly = post.userId !== userId && post.coauthorUserIds.includes(userId);
      const authorLine = isCoauthoredOnly ? getProfilePostAuthorLine(post, forumType) : null;

      return (
        <article key={post._id} className="block overflow-visible border-b border-[light-dark(rgba(140,110,70,.14),--alpha(var(--lw-color-grey-alpha)/28%))] px-0 pt-3.5 pb-[15px] last-of-type:border-b-0 hover:opacity-100 max-[631px]:py-3">
          <Link
            to={postGetPageUrl(post)}
            className={PROFILE_PAGE_ARTICLE_LINK_CLASSES}
          >
            <div className="flex min-w-0 flex-col overflow-visible max-[631px]:gap-[7px]">
              <div className={classNames(
                "min-w-0 items-stretch gap-3.5 max-[751px]:gap-2.5",
                hasListImage ? "flex" : "block",
              )}>
                <div className={classNames(
                  "flex min-w-0 flex-1 flex-col max-[751px]:h-auto max-[751px]:min-h-0 max-[751px]:gap-[7px] max-[751px]:overflow-visible",
                  hasListImage ? "h-[120px] min-h-[120px] gap-1 overflow-hidden" : "h-auto min-h-0 gap-[7px] overflow-visible",
                )}>
                  <h3 className="m-0 font-header text-[20px] leading-[1.2] font-normal -tracking-[0.015em] whitespace-normal text-normal max-[631px]:overflow-visible max-[631px]:text-[18px] max-[631px]:leading-[1.28] max-[631px]:wrap-break-word max-[631px]:text-clip">
                    <span className="relative z-1 line-clamp-2 min-w-0 no-underline transition-opacity duration-150 hover:opacity-84">{post.title}</span>
                  </h3>
                  {authorLine && <div className="-mt-px text-[13px] leading-[1.35] text-dim">by {authorLine}</div>}
                  {summary && (
                    <div className={classNames(
                      "mt-px font-serif text-[14px] leading-[1.48] text-slightly-dim2 max-[751px]:min-h-auto max-[751px]:flex-none",
                      hasListImage ? "min-h-0 flex-[1_1_0]" : "min-h-auto flex-none",
                    )}>
                      <p className={classNames(
                        "relative z-1 m-0 overflow-hidden font-serif text-[14px] leading-[1.48] font-normal whitespace-pre-wrap text-slightly-dim2 transition-opacity duration-150 after:pointer-events-none after:absolute after:right-0 after:bottom-0 after:h-[1lh] after:w-[5.2em] after:bg-profile-page-background after:mask-[linear-gradient(to_right,transparent,light-dark(black,white))] max-[751px]:[display:-webkit-box] max-[751px]:max-h-none max-[751px]:text-ellipsis max-[751px]:[-webkit-box-orient:vertical] max-[751px]:after:hidden",
                        hasListImage ? "max-h-[round(down,100%,1lh)] max-[751px]:[-webkit-line-clamp:2]" : "[display:-webkit-box] max-h-none text-ellipsis [-webkit-box-orient:vertical] [-webkit-line-clamp:3] after:hidden",
                      )}>{summary}</p>
                    </div>
                  )}
                  <div className="mt-auto flex min-h-5 items-center gap-[9px]">
                    <LWTooltip title={<ExpandedDate date={post.postedAt!} />}>
                      <span className="text-[12px] leading-[1.35] font-medium tracking-[0.45px] whitespace-nowrap text-dim uppercase">{formatReadableDate(post.postedAt!, timezone, now)}</span>
                    </LWTooltip>
                    <span className="text-[12px] leading-none font-medium text-dim" aria-hidden="true">•</span>
                    <LWTooltip title="Karma score">
                      <span className="text-[12px] leading-[1.35] font-semibold tracking-[0.2px] whitespace-nowrap text-slightly-dim2">{post.baseScore ?? 0}</span>
                    </LWTooltip>
                  </div>
                </div>
                {hasListImage && (
                  <div
                    className="block aspect-16/9 h-auto w-[204px] flex-[0_0_204px] self-stretch rounded-[7px] bg-grey-alpha/7 bg-cover bg-center mix-blend-multiply transition-opacity duration-150 max-[751px]:hidden dark:mix-blend-normal"
                    style={{
                      backgroundImage: cssUrl(imageUrl),
                    }}
                  ></div>
                )}
              </div>
            </div>
          </Link>
        </article>
      );
    })}

    <LoadMore {...loadMoreProps} />
  </TabPanel>
}
