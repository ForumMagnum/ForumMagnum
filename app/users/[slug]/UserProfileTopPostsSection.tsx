"use client";

import React, { Suspense } from "react";
import { gql } from "@/lib/generated/gql-codegen";
import { useSuspenseQuery } from "@/lib/crud/useQuery";
import { postGetPageUrl } from "@/lib/collections/posts/helpers";
import classNames from "classnames";
import LWTooltip from "@/components/common/LWTooltip";
import { ExpandedDate } from "@/components/common/FormatDate";
import { useTimezone } from "@/components/common/withTimezone";
import { useCurrentTime } from "@/lib/utils/TimeProvider";
import { Link } from "@/lib/reactRouterWrapper";
import { PROFILE_PAGE_ARTICLE_LINK_CLASSES } from "./profileStyles";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { cleanPostPreviewText, cssUrl, DEFAULT_PREVIEWS, formatReadableDate, getDefaultPreview } from "./userProfilePageUtil";
import times from "lodash/times";
import { seededShuffle } from "@/lib/random";

const TOP_POSTS_LABEL_CLASSES = "m-0 p-0 text-[13px] font-normal tracking-[0.8px] text-dim uppercase";
const POST_ARTICLE_CLASSES = "mt-0 grid grid-cols-6 gap-[25px] overflow-visible border-b border-[light-dark(rgba(140,110,70,.14),--alpha(var(--lw-color-grey-alpha)/28%))] pb-[30px] text-inherit no-underline hover:opacity-100 max-[751px]:flex max-[751px]:flex-col-reverse max-[751px]:gap-4";
const POST_ARTICLE_TOP_CLASSES = "group/post-article-top grid-cols-6";
const POST_CONTENT_CLASSES = "col-[1/4] ml-0 flex aspect-3/2 min-w-0 flex-col overflow-hidden pl-0 transition-opacity duration-150 max-[751px]:aspect-auto max-[751px]:h-auto max-[751px]:max-h-none max-[751px]:w-full";
const POST_IMAGE_CLASSES = "col-[4/7] flex aspect-3/2 items-center justify-center rounded-[4px] bg-cover bg-center text-[14px] text-[light-dark(rgba(255,255,255,.87),rgba(0,0,0,.92))] mix-blend-multiply transition-opacity duration-150 max-[751px]:aspect-auto max-[751px]:h-[220px] max-[751px]:w-full max-[631px]:h-[200px] dark:mix-blend-normal";
const POST_TITLE_CLASSES = "mx-0 mt-0 mb-[18px] line-clamp-4 max-w-full shrink-0 pl-0 font-header font-normal -tracking-[0.02em] wrap-break-word whitespace-normal text-normal transition-opacity duration-150 group-hover/post-article-top:opacity-84";
const POST_SUMMARY_WRAPPER_CLASSES = "mb-2.5 min-h-0 flex-[1_1_0] font-serif text-[15px] leading-[1.6] text-slightly-dim2 max-[751px]:mb-4 max-[751px]:min-h-auto max-[751px]:flex-none";
const POST_SUMMARY_CLASSES = "relative m-0 max-h-[round(down,100%,1lh)] overflow-hidden font-serif text-[16.8px] leading-[1.6] font-normal whitespace-pre-line text-slightly-dim2 after:pointer-events-none after:absolute after:right-0 after:bottom-0 after:h-[1lh] after:w-[6em] after:bg-profile-page-background after:mask-[linear-gradient(to_right,transparent,black)] max-[901px]:wrap-break-word max-[751px]:line-clamp-4 max-[751px]:max-h-none max-[751px]:text-ellipsis dark:after:mask-[linear-gradient(to_right,transparent,white)]";
const POST_META_BAR_CLASSES = "flex shrink-0 items-baseline gap-2.5 text-[13px] text-dim";
const SMALL_ARTICLE_CLASSES = "group/small-article col-span-2 flex flex-col";
const SMALL_ARTICLE_IMAGE_CLASSES = "flex aspect-3/2 w-full items-center justify-center overflow-hidden rounded-[4px] bg-cover bg-center text-[12px] text-[light-dark(rgba(255,255,255,.87),rgba(0,0,0,.92))] mix-blend-multiply transition-opacity duration-150 dark:mix-blend-normal";
const SMALL_ARTICLE_CONTENT_CLASSES = "flex flex-col gap-4 px-0 pt-[15px] pb-0 transition-opacity duration-150";
const SMALL_ARTICLE_TITLE_CLASSES = "m-0 line-clamp-2 min-h-[42px] font-header text-[16px] leading-[1.3] font-normal -tracking-[0.02em] text-ellipsis text-normal transition-opacity duration-150 group-hover/small-article:opacity-84 max-[631px]:wrap-break-word max-[631px]:whitespace-normal";
const SMALL_KARMA_CLASSES = "text-[13px] font-semibold -tracking-[0.01em] text-slightly-dim2";
const SMALL_DATE_CLASSES = "text-[13px] font-normal tracking-[0] text-dim";

const ProfileTopPostsQuery = gql(`
  query ProfileTopPostsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {
    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...ProfileTopPost
      }
      totalCount
    }
  }
  fragment ProfileTopPost on Post {
    ...PostsMinimumInfo
    baseScore
    postedAt
    socialPreviewData { imageUrl }
    contentsExcerpt { _id plaintextDescription }
  }
`);

const TOP_POSTS_LIMIT = 4;

function getTopPostsTooltipTitle(user: UsersProfile): string {
  const hasPinnedPosts = (user.pinnedPostIds?.length ?? 0) >= TOP_POSTS_LIMIT;
  return hasPinnedPosts ? "User selected" : "Based on karma";
}

function getPostImageUrl(
  post: ProfileTopPost,
  topPostDefaultImages: string[],
  topPostIndex?: number,
): string {
  const fallback = topPostIndex !== undefined
    ? topPostDefaultImages[topPostIndex % topPostDefaultImages.length]
    : getDefaultPreview(post?._id ?? "0");
  const url = post?.socialPreviewData?.imageUrl;
  const trimmedUrl = url?.trim();
  if (!trimmedUrl) return fallback;
  if (trimmedUrl === "null" || trimmedUrl === "undefined") return fallback;
  // Google-hosted images (Docs embeds, profile photos) don't render well as
  // post preview cards, so fall back to a placeholder instead
  if (trimmedUrl.includes("lh3.googleusercontent.com") || trimmedUrl.includes("docs.google.com")) {
    return fallback;
  }
  if (trimmedUrl.includes("res.cloudinary.com") && trimmedUrl.includes("/upload/")) {
    // Some legacy posts have an empty cloudinary public ID, which yields
    // URLs like `.../upload/.../` that render as broken images.
    const urlWithoutQuery = trimmedUrl.split(/[?#]/)[0];
    if (urlWithoutQuery.endsWith("/")) return fallback;
    return trimmedUrl.replace("/upload/", "/upload/c_fill,g_auto,f_auto,q_auto/");
  }
  return trimmedUrl;
}

function getPostBackgroundImage(
  post: ProfileTopPost,
  topPostDefaultImages: string[],
  topPostIndex?: number,
): string {
  const fallback = topPostIndex !== undefined
    ? topPostDefaultImages[topPostIndex % topPostDefaultImages.length]
    : getDefaultPreview(post?._id ?? "0");
  const imageUrl = getPostImageUrl(post, topPostDefaultImages, topPostIndex);
  if (imageUrl === fallback) return cssUrl(fallback);
  // Keep a fallback layer so broken/404 primary URLs still render a placeholder.
  return `${cssUrl(imageUrl)}, ${cssUrl(fallback)}`;
}

function getTopPostSummary(post: { contentsExcerpt?: { plaintextDescription?: string | null } | null }): string {
  return cleanPostPreviewText(post?.contentsExcerpt?.plaintextDescription ?? "");
}

export function UserProfileTopPostsSection({user}: {user: UsersProfile}) {
  return <Suspense fallback={<UserProfileTopPostsSectionFallback user={user} />}>
    <UserProfileTopPostsSectionQuery user={user} />
  </Suspense>
}

export function UserProfileTopPostsSectionFallback({user}: {user: UsersProfile}) {
  const numPinnedPosts = user.pinnedPostIds?.length ?? 0;
  const hasPinnedPosts = numPinnedPosts >= TOP_POSTS_LIMIT;
  const numTotalPosts = user.postCount;
  const numPosts = hasPinnedPosts ? numPinnedPosts : numTotalPosts;
  const numTopPosts = Math.min(numPosts, TOP_POSTS_LIMIT);
  
  return <UserProfileTopPostsSectionInner user={user} topPosts={times(numTopPosts, ()=>null)} />;
}

export function UserProfileTopPostsSectionQuery({user}: {user: UsersProfile}) {
  const userId = user._id;
  const pinnedPostIds = user.pinnedPostIds ?? [];
  const hasPinnedPosts = pinnedPostIds.length >= TOP_POSTS_LIMIT;

  const { data } = useSuspenseQuery(ProfileTopPostsQuery, {
    variables: {
      selector: hasPinnedPosts
        ? { default: { exactPostIds: pinnedPostIds } }
        : (userId
          ? { userPosts: { userId, sortedBy: "top", excludeEvents: true, authorIsUnreviewed: null, filter: "notRejected" } }
          : undefined
        ),
      limit: TOP_POSTS_LIMIT,
      enableTotal: false,
    },
    fetchPolicy: "cache-and-network",
  });

  // When using pinned posts, reorder results to match the pinned order.
  const postResults = data?.posts?.results ?? [];
  const visiblePostResults = postResults.filter(post => !post.rejected);
  const topPosts = hasPinnedPosts
    ? filterNonnull(pinnedPostIds.map(id => visiblePostResults.find(p => p._id === id)))
    : visiblePostResults;

  return <UserProfileTopPostsSectionInner user={user} topPosts={topPosts} />
}

export function UserProfileTopPostsSectionInner({user, topPosts}: {
  user: UsersProfile,
  topPosts: (ProfileTopPost|null)[]
}) {
  const topPostsTooltipTitle = getTopPostsTooltipTitle(user);

  const topPost = topPosts[0];
  const smallArticles = topPosts.slice(1, TOP_POSTS_LIMIT);
  const topPostDefaultImages = seededShuffle(DEFAULT_PREVIEWS, user._id);
  const hasEnoughTopPosts = topPosts.length >= 4;

  if (!hasEnoughTopPosts) return null;

  return (
    <>
      <div className="mt-[25px] mb-[15px] ml-0 pl-0">
        <LWTooltip title={topPostsTooltipTitle} placement="bottom">
          <span className={classNames(TOP_POSTS_LABEL_CLASSES, "block max-[631px]:hidden")}>Top posts</span>
          <span className={classNames(TOP_POSTS_LABEL_CLASSES, "hidden max-[631px]:block")}>Top post</span>
        </LWTooltip>
      </div>

      <TopPostBigArticle post={topPost} topPostDefaultImages={topPostDefaultImages} />

      <div className="mt-[30px] grid grid-cols-6 gap-[25px] border-b border-[light-dark(rgba(140,110,70,.14),--alpha(var(--lw-color-grey-alpha)/28%))] pb-[30px] max-[631px]:hidden">
        {smallArticles.map((post, idx) => <TopPostSmallArticle
          key={post ? post._id : idx}
          post={post}
          topPostDefaultImages={topPostDefaultImages}
          idx={idx}
        />)}
      </div>
    </>
  )
}

function TopPostBigArticle({post, topPostDefaultImages}: {
  post: ProfileTopPost|null
  topPostDefaultImages: string[]
}) {
  const { timezone } = useTimezone();
  const now = useCurrentTime();
  if (post) {
    return <Link
      to={postGetPageUrl(post)}
      className={classNames(POST_ARTICLE_CLASSES, POST_ARTICLE_TOP_CLASSES)}
    >
      <div className={POST_CONTENT_CLASSES}>
        <h2 className={classNames(POST_TITLE_CLASSES, "text-[44px] leading-[1.1]")}>
          {post.title}
        </h2>
        <div className={POST_SUMMARY_WRAPPER_CLASSES}>
          <p className={POST_SUMMARY_CLASSES}>{getTopPostSummary(post)}</p>
        </div>
        <div className={POST_META_BAR_CLASSES}>
          <LWTooltip title="Karma score">
            <span className="text-[13px] font-semibold -tracking-[0.01em] text-slightly-dim2">{post.baseScore ?? 0}</span>
          </LWTooltip>
          <LWTooltip title={<ExpandedDate date={post.postedAt!} />}>
            <span className="text-[13px] font-normal tracking-[0] text-dim">{formatReadableDate(post.postedAt!, timezone, now)}</span>
          </LWTooltip>
        </div>
      </div>
      <div
        className={POST_IMAGE_CLASSES}
        style={{ backgroundImage: getPostBackgroundImage(post, topPostDefaultImages, 0) }}
      ></div>
    </Link>
  } else {
    return <div className={classNames(POST_ARTICLE_CLASSES, POST_ARTICLE_TOP_CLASSES)}>
      <div className={POST_CONTENT_CLASSES}>
        <h2 className={classNames(POST_TITLE_CLASSES, "text-[44px] leading-[1.1]")}>{" "}</h2>
        <div className={POST_SUMMARY_WRAPPER_CLASSES}>
          <p className={POST_SUMMARY_CLASSES} />
        </div>
        <div className={POST_META_BAR_CLASSES} />
      </div>
      <div className={POST_IMAGE_CLASSES}/>
    </div>
  }
}

function TopPostSmallArticle({post, topPostDefaultImages, idx}: {
  post: ProfileTopPost|null
  topPostDefaultImages: string[],
  idx: number
}) {
  const { timezone } = useTimezone();
  const now = useCurrentTime();

  if (post) {
    const imageBackground = getPostBackgroundImage(post, topPostDefaultImages, idx + 1);
    return <article className={SMALL_ARTICLE_CLASSES}>
      <Link
        to={postGetPageUrl(post)}
        className={PROFILE_PAGE_ARTICLE_LINK_CLASSES}
      >
        <div
          className={SMALL_ARTICLE_IMAGE_CLASSES}
          style={{ backgroundImage: imageBackground }}
        />
        <div className={SMALL_ARTICLE_CONTENT_CLASSES}>
          <h3 className={SMALL_ARTICLE_TITLE_CLASSES}>
            {post.title}
          </h3>
          <div className="flex items-baseline gap-2.5">
            <LWTooltip title="Karma score">
              <span className={SMALL_KARMA_CLASSES}>{post.baseScore ?? 0}</span>
            </LWTooltip>
            <LWTooltip title={<ExpandedDate date={post.postedAt!} />}>
              <span className={SMALL_DATE_CLASSES}>{formatReadableDate(post.postedAt!, timezone, now)}</span>
            </LWTooltip>
          </div>
        </div>
      </Link>
    </article>
  } else {
    return <article className={SMALL_ARTICLE_CLASSES}>
      <div className={SMALL_ARTICLE_IMAGE_CLASSES} />
      <div className={SMALL_ARTICLE_CONTENT_CLASSES}>
        <h3 className={SMALL_ARTICLE_TITLE_CLASSES}/>
        <div className="flex items-baseline gap-2.5">
          <span className={SMALL_KARMA_CLASSES}>&nbsp;</span>
          <span className={SMALL_DATE_CLASSES}>&nbsp;</span>
        </div>
      </div>
    </article>
  }
}
