"use client";

import React from "react";
import classNames from "classnames";
import { gql } from "@/lib/generated/gql-codegen";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import LoadMore from "@/components/common/LoadMore";
import { Link } from "@/lib/reactRouterWrapper";
import PostsTooltip from "@/components/posts/PostsPreviewTooltip/PostsTooltip";
import { commentGetPageUrlFromIds } from "@/lib/collections/comments/helpers";
import { postGetPageUrl } from "@/lib/collections/posts/helpers";
import { PROFILE_PAGE_READ_MORE_LINK_CLASSES } from "./profileStyles";

const DIAMONDS_SECTION_HEADER_CLASSES = "mb-2 flex h-5 items-center justify-between border-b border-[light-dark(rgba(140,110,70,.14),--alpha(var(--lw-color-grey-alpha)/28%))] pb-1.5";
const DIAMONDS_SECTION_TITLE_CLASSES = "text-[13px] font-semibold tracking-[0.8px] text-dim uppercase";
const DIAMONDS_SECTION_COUNT_CLASSES = "font-normal tracking-[0] normal-case";
const DIAMOND_LINK_CLASSES = "block size-2.5 no-underline [clip-path:polygon(50%_0%,100%_50%,50%_100%,0%_50%)] hover:opacity-50";

const DIAMONDS_INITIAL = 250;
const DIAMONDS_SHOW_ALL_LIMIT = 2000;
const COMMENT_DIAMONDS_INITIAL = 500;
const COMMENT_DIAMONDS_SHOW_ALL_LIMIT = 20000;

const ProfilePostDiamondDataQuery = gql(`
  query ProfilePostDiamondDataQuery($userId: String!, $limit: Int!) {
    ProfileDiamondPosts(userId: $userId, limit: $limit) {
      results {
        _id
        slug
        date
        karma
        isReviewWinner
        isCurated
      }
      totalCount
    }
  }
`);

const ProfileCommentDiamondDataQuery = gql(`
  query ProfileCommentDiamondDataQuery($userId: String!, $limit: Int!) {
    ProfileDiamondComments(userId: $userId, limit: $limit) {
      results {
        id
        date
        karma
        postId
      }
      totalCount
    }
  }
`);

function formatCountWithCommas(count: number): string {
  return count.toLocaleString();
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getDiamondKarmaStyle(karma: number, isGold: boolean, maxKarmaForFullOpacity = 100): React.CSSProperties | undefined {
  if (isGold) return undefined;
  const alpha = 0.2 + (0.8 * clamp((karma / maxKarmaForFullOpacity), 0, 1));
  return { opacity: alpha };
}

function useProfileDiamondDataWithLoadMore(userId: string) {
  const {
    data: postDiamondData,
    previousData: previousPostDiamondData,
    loadMoreProps: postDiamondsLoadMoreProps,
  } = useQueryWithLoadMore(ProfilePostDiamondDataQuery, {
    skip: !userId,
    variables: {
      userId,
      limit: DIAMONDS_INITIAL,
    },
    fetchPolicy: "cache-and-network",
    itemsPerPage: DIAMONDS_SHOW_ALL_LIMIT - DIAMONDS_INITIAL,
    ssr: false,
  });

  const {
    data: commentDiamondData,
    previousData: previousCommentDiamondData,
    loadMoreProps: commentDiamondsLoadMoreProps,
  } = useQueryWithLoadMore(ProfileCommentDiamondDataQuery, {
    skip: !userId,
    variables: {
      userId,
      limit: COMMENT_DIAMONDS_INITIAL,
    },
    fetchPolicy: "cache-and-network",
    itemsPerPage: COMMENT_DIAMONDS_SHOW_ALL_LIMIT - COMMENT_DIAMONDS_INITIAL,
    ssr: false,
  });

  const diamondPosts = postDiamondData?.ProfileDiamondPosts?.results
    ?? previousPostDiamondData?.ProfileDiamondPosts?.results
    ?? [];
  const commentDiamonds = commentDiamondData?.ProfileDiamondComments?.results
    ?? previousCommentDiamondData?.ProfileDiamondComments?.results
    ?? [];

  const postDiamondCount = postDiamondData?.ProfileDiamondPosts?.totalCount
    ?? previousPostDiamondData?.ProfileDiamondPosts?.totalCount
    ?? 0;
  const commentDiamondCount = commentDiamondData?.ProfileDiamondComments?.totalCount
    ?? previousCommentDiamondData?.ProfileDiamondComments?.totalCount
    ?? 0;

  return {
    diamondPosts,
    commentDiamonds,
    postDiamondCount,
    commentDiamondCount,
    canShowAllPostDiamonds: postDiamondCount > DIAMONDS_INITIAL,
    canShowAllCommentDiamonds: commentDiamondCount > COMMENT_DIAMONDS_INITIAL,
    postDiamondsLoadMoreProps,
    commentDiamondsLoadMoreProps,
  };
}

export default function ProfileDiamondSections({ userId }: {
  userId: string;
}) {
  const {
    diamondPosts,
    commentDiamonds,
    postDiamondCount,
    commentDiamondCount,
    canShowAllPostDiamonds,
    canShowAllCommentDiamonds,
    postDiamondsLoadMoreProps,
    commentDiamondsLoadMoreProps,
  } = useProfileDiamondDataWithLoadMore(userId);

  return (
    <>
      {diamondPosts.length > 0 && (
        <div className="mt-7">
          <div className={DIAMONDS_SECTION_HEADER_CLASSES}>
            <div className={DIAMONDS_SECTION_TITLE_CLASSES}>
              Posts <span className={DIAMONDS_SECTION_COUNT_CLASSES}>({formatCountWithCommas(postDiamondCount)})</span>
            </div>
            {canShowAllPostDiamonds && (
              postDiamondsLoadMoreProps.hidden ? (
                <span className={classNames(PROFILE_PAGE_READ_MORE_LINK_CLASSES, "invisible")}>
                  Show all
                </span>
              ) : (
                <LoadMore
                  {...postDiamondsLoadMoreProps}
                  totalCount={undefined}
                  className="font-sans text-[14px] font-normal text-primary-main! no-underline hover:opacity-67"
                  loadingClassName="mr-0"
                  message="Show all"
                />
              )
            )}
          </div>
          <div className="flex flex-wrap gap-0.5">
            {diamondPosts.map((post) => {
              const isGold = post.isReviewWinner || post.isCurated;
              const postUrl = postGetPageUrl(post);
              return (
                <PostsTooltip
                  key={post._id}
                  postId={post._id}
                  placement="bottom-start"
                  As="span"
                  clickable
                >
                  <Link
                    to={postUrl}
                    className={classNames(
                      DIAMOND_LINK_CLASSES,
                      isGold ? "border-[light-dark(#b8860b,#daa520)] bg-[light-dark(#b8860b,#daa520)]" : "bg-primary-main",
                    )}
                    style={getDiamondKarmaStyle(post.karma, isGold)}
                  />
                </PostsTooltip>
              );
            })}
          </div>
        </div>
      )}
      {commentDiamonds.length > 0 && (
        <div className="mt-7">
          <div className={DIAMONDS_SECTION_HEADER_CLASSES}>
            <div className={DIAMONDS_SECTION_TITLE_CLASSES}>
              Comments <span className={DIAMONDS_SECTION_COUNT_CLASSES}>({formatCountWithCommas(commentDiamondCount)})</span>
            </div>
            {canShowAllCommentDiamonds && (
              commentDiamondsLoadMoreProps.hidden ? (
                <span className={classNames(PROFILE_PAGE_READ_MORE_LINK_CLASSES, "invisible")}>
                  Show all
                </span>
              ) : (
                <LoadMore
                  {...commentDiamondsLoadMoreProps}
                  totalCount={undefined}
                  className="font-sans text-[14px] font-normal text-primary-main! no-underline hover:opacity-67"
                  loadingClassName="mr-0"
                  message="Show all"
                />
              )
            )}
          </div>
          <div className="flex flex-wrap gap-0.5">
            {commentDiamonds.map((comment) => {
              const commentUrl = commentGetPageUrlFromIds({
                postId: comment.postId,
                commentId: comment.id,
              });
              return (
                <PostsTooltip
                  key={comment.id}
                  postId={comment.postId}
                  commentId={comment.id}
                  placement="bottom-start"
                  As="span"
                  clickable
                >
                  <Link
                    to={commentUrl}
                    className={classNames(DIAMOND_LINK_CLASSES, "bg-primary-main")}
                    style={getDiamondKarmaStyle(comment.karma, false, 50)}
                  />
                </PostsTooltip>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
