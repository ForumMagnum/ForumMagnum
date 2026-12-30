"use client";
import React from "react";
import classNames from "classnames";
import CommentPool from "@/components/comments/CommentPool/CommentPool";
import { truncatedInitialStates } from "@/components/comments/CommentPool/standardInitialStates";
import LoadMore from "@/components/common/LoadMore";
import { gql } from "@/lib/generated/gql-codegen";
import { PROFILE_PAGE_SORT_PANEL_HEADER_CLASSES, PROFILE_PAGE_SORT_PANEL_OPTION_CLASSES, PROFILE_PAGE_EMPTY_STATE_CONTAINER_CLASSES, PROFILE_PAGE_EMPTY_STATE_DESCRIPTION_CLASSES, TabPanel } from "./profileStyles";
import { z } from "zod";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";

const ProfilePageCommentsQuery = gql(`
  query ProfilePageCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentsListWithParentMetadata
      }
      totalCount
    }
  }
`);

const INITIAL_COMMENTS_TO_SHOW = 20;

export const profilePageCommentsTabSortOrderSchema = z.enum(["new", "top"]);
export const profilePageCommentsTabSettingsSchema = z.object({
  sortBy: profilePageCommentsTabSortOrderSchema,
});
export type ProfilePageCommentsTabSettings = z.infer<typeof profilePageCommentsTabSettingsSchema>;

export const defaultProfilePageCommentsTabSettings: ProfilePageCommentsTabSettings = {
  sortBy: "new",
};

export function ProfilePageCommentsTabSettingsForm({
  settings,
  onChange,
}: {
  settings: ProfilePageCommentsTabSettings,
  onChange: (settings: ProfilePageCommentsTabSettings) => void,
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
        settings.sortBy === "top" ? "text-normal" : "text-dim40",
      )}
      onClick={() => onChange({ sortBy: "top" })}
      type="button"
    >
      Top
    </button>
  </div>;
}

export function ProfilePageCommentsTabContents({user, settings}: {
  user: UsersProfile,
  settings: ProfilePageCommentsTabSettings,
}) {
  const userId = user._id;

  const { data, loading, loadMoreProps } = useQueryWithLoadMore(ProfilePageCommentsQuery, {
    skip: !userId,
    variables: {
      selector: userId ? { profileComments: { userId, sortBy: settings.sortBy, authorIsUnreviewed: null } } : undefined,
      limit: INITIAL_COMMENTS_TO_SHOW,
      enableTotal: true,
    },
    itemsPerPage: INITIAL_COMMENTS_TO_SHOW,
    fetchPolicy: "cache-and-network",
  });

  const comments = data?.comments?.results ?? [];
  const hasComments = user.commentCount > 0;

  return <TabPanel className="flex flex-col pt-3">
    {!hasComments && !loading && (
      <div className={PROFILE_PAGE_EMPTY_STATE_CONTAINER_CLASSES}>
        <p className={PROFILE_PAGE_EMPTY_STATE_DESCRIPTION_CLASSES}>{user.displayName} has not written any comments yet.</p>
      </div>
    )}
    {comments.map((comment) => (
      <CommentPool
        key={comment._id}
        treeOptions={{
          condensed: false,
          post: comment.post || undefined,
          tag: comment.tag || undefined,
          showPostTitle: true,
        }}
        comments={[comment]}
        getInitialStates={truncatedInitialStates}
        loadReplies="direct"
      />
    ))}
    <LoadMore {...loadMoreProps} />
  </TabPanel>;
}
