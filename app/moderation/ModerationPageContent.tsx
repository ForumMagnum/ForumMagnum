"use client";

import React, { useState } from 'react';
import { Link } from '@/lib/reactRouterWrapper';
import { userGetProfileUrlFromSlug } from '@/lib/collections/users/helpers';
import { postGetPageUrl } from '@/lib/collections/posts/helpers';

// The URL of /moderation with one list at the given offset and options. The
// other lists' parameters are left out, so that every URL is a view of a single
// list, and the number of URLs is the sum of the lists' pages rather than their
// product.
const getModerationListUrl = (listName: string, offset: number, options: Record<string, boolean>): string => {
  const offsetParams = offset > 0 ? [[`${listName}Offset`, String(offset)]] : [];
  const optionParams = Object.entries(options).filter(([_name, enabled]) => enabled).map(([name]) => [name, 'true']);
  const search = new URLSearchParams([...offsetParams, ...optionParams]).toString();
  return search ? `/moderation?${search}` : '/moderation';
};

// Helper to handle our custom user types
const userGetProfileUrl = (user: { slug: string } | null): string => {
  if (!user) return "";
  return userGetProfileUrlFromSlug(user.slug);
};
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import CommentPool from '@/components/comments/CommentPool/CommentPool';
import { singleLineInitialStates } from '@/components/comments/CommentPool/standardInitialStates';
import Loading from '@/components/vulcan-core/Loading';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import classNames from 'classnames';

const ModeratorCommentsMultiQuery = gql(`
  query multiModeratorCommentsQuery($commentIds: [String!]!) {
    comments(selector: { default: { commentIds: $commentIds } }) {
      results {
        ...ShortformComments
      }
    }
  }
`);

// Type definitions
export type ModerationUserMin = {
  __typename?: 'User';
  _id: string;
  displayName: string | null;
  slug: string;
};

export type ModerationPostMin = {
  __typename?: 'Post';
  _id: string;
  title: string;
  slug: string;
};

export type ModerationComment = {
  _id: string;
  userId: string | null;
  postId: string | null;
  deletedDate?: Date | null;
  postedAt?: Date | null;
  deletedReason?: string | null;
  rejectedReason?: string | null;
  deletedPublic?: boolean | null;
  contents?: any;
  user: ModerationUserMin | null;
  deletedByUser?: ModerationUserMin | null;
  reviewedByUser?: ModerationUserMin | null;
  post: ModerationPostMin | null;
};

export type ModerationPost = {
  _id: string;
  title: string;
  slug: string;
  userId: string | null;
  createdAt?: Date;
  postedAt?: Date | null;
  rejectedReason?: string | null;
  contents?: any;
  user: ModerationUserMin | null;
  reviewedByUser?: ModerationUserMin | null;
  bannedUsers?: ModerationUserMin[];
};

export type ModerationUser = {
  _id: string;
  displayName: string | null;
  slug: string;
  bannedFrontpageUsers: ModerationUserMin[];
  bannedPersonalUsers: ModerationUserMin[];
};

export type ModeratorComment = {
  __typename: 'Comment';
  _id: string;
  userId: string | null;
  postId: string | null;
  postedAt?: Date | null;
  contents?: any;
  user: ModerationUserMin | null;
  post: ModerationPostMin | null;
};

export type ActiveRateLimitDetails = {
  actionType: string;
  rateLimitType: string;
  rateLimitCategory: "static" | "rolling" | "timed";
  itemsPerTimeframe: number;
  timeframeLength: number;
  timeframeUnit: string;
  rateLimitMessage: string;
  activatedAt: Date;
};

export type ModerationUserFull = {
  _id: string;
  displayName: string | null;
  slug: string;
  createdAt?: Date | null;
  karma?: number | null;
  postCount?: number | null;
  commentCount?: number | null;
};

export type ActiveRateLimit = {
  userId: string;
  rateLimits: ActiveRateLimitDetails[];
  mostRecentActivation: Date;
  user: ModerationUserFull | null;
};

export type GloballyBannedUser = {
  _id: string;
  displayName: string | null;
  slug: string;
  karma: number | null;
  createdAt: Date | null;
  postCount: number | null;
  commentCount: number | null;
  banned: Date | null;
};

const styles = defineStyles("ModerationPageContent", (theme: ThemeType) => ({
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    tableLayout: 'auto',
    '@media (max-width: 768px)': {
      padding: '0px 8px',
      display: 'block',
      fontSize: '11px',
      '& thead': {
        display: 'none'
      },
      '& tbody': {
        display: 'block'
      },
      '& tr': {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        borderBottom: `${theme.palette.border.grey300}`,
        padding: '6px 0',
        gap: '4px 8px',
        '&:last-child': {
          borderBottom: 'none'
        }
      },
      '& td': {
        display: 'inline-flex',
        alignItems: 'baseline',
        border: 'none',
        padding: '2px 4px',
        gap: '4px',
        '&:before': {
          content: 'attr(data-label) ": "',
          fontWeight: 600,
          color: theme.palette.text.dim,
          fontSize: '10px',
          whiteSpace: 'nowrap'
        }
      }
    }
  },
}));

const ESSAY_CLASSES = "rounded-[4px] bg-panel-default px-4 py-3 text-[13px] leading-[1.5] [&_a]:text-primary-main [&_a]:no-underline [&_a]:hover:underline [&_h2]:mt-0 [&_p]:mb-2 [&_p]:last:mb-0";
const ESSAY_TITLE_CLASSES = "mb-2 text-[16px] font-semibold text-primary";
const SECTION_CLASSES = "mb-5 overflow-hidden rounded-[4px] bg-page-active-area-background";
const SECTION_HEADER_CLASSES = "flex items-center justify-between bg-panel-default px-3 py-2 text-[14px] font-semibold text-primary";
const TH_CLASSES = "bg-panel-default px-2.5 py-1.5 text-left text-[12px] font-semibold whitespace-nowrap text-dim max-[769px]:px-1.5 max-[769px]:py-1 max-[769px]:text-[10px]";
const TD_CLASSES = "px-2.5 py-1.5 text-[13px] leading-[1.4] text-primary max-[769px]:px-1.5 max-[769px]:py-1 max-[769px]:text-[11px] max-[769px]:whitespace-normal";
const TR_CLASSES = "cursor-pointer transition-[background-color] duration-150 hover:bg-panel-default";
const TR_NON_EXPANDABLE_CLASSES = "transition-[background-color] duration-150 hover:bg-panel-default";
const LINK_CLASSES = "text-primary-main no-underline hover:underline";
const TITLE_LINK_CLASSES = "block max-w-[300px] truncate text-primary-main no-underline hover:underline max-[769px]:max-w-none max-[769px]:overflow-visible max-[769px]:text-clip max-[769px]:whitespace-normal";
const DATE_CLASSES = "text-[12px] whitespace-nowrap text-dim";
const EXPANDED_CONTENT_CLASSES = "max-w-[800px] bg-panel-default p-3 text-[13px] leading-[1.5] text-primary [&_li]:mb-1.5 [&_li]:last:mb-0 [&_ol]:m-0 [&_ol]:list-none [&_ol]:p-0 [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0";
const USER_BADGE_CLASSES = "inline-block rounded-sm bg-primary-light px-1.5 py-[3px] text-[12px] whitespace-nowrap text-always-white no-underline transition-[background-color] duration-150 hover:bg-primary-main";
const PAGE_BUTTON_CLASSES = "min-w-8 cursor-pointer rounded-sm bg-page-active-area-background px-2 py-1 text-[12px] text-primary-main";
const PAGE_BUTTON_DISABLED_CLASSES = "min-w-8 cursor-not-allowed rounded-sm bg-grey-200 px-2 py-1 text-[12px] text-grey-600";
const EMPTY_CLASSES = "p-5 text-center text-[13px] text-grey-600";
const REASON_CLASSES = "max-w-[600px] truncate pr-3 leading-[1.4] max-[769px]:line-clamp-2 max-[769px]:max-w-none max-[769px]:whitespace-normal min-[769px]:**:m-0 min-[769px]:**:inline min-[769px]:**:p-0 [&_br]:hidden [&_li]:not-last:after:whitespace-pre [&_li]:not-last:after:content-['_'] [&_ol]:list-none [&_p]:not-last:after:whitespace-pre [&_p]:not-last:after:content-['_'] [&_ul]:list-none";
const FILTER_CHECKBOX_CLASSES = "flex cursor-pointer items-center gap-1 text-[12px] whitespace-nowrap select-none [&_input]:cursor-pointer";
const SECTION_HEADER_FLEX_CLASSES = "flex flex-wrap items-center justify-between gap-2";

interface Props {
  moderatorCommentIds: string[];
  moderatorCommentsCount: number;
  moderatorCommentsOffset: number;
  moderatorPosts: ModerationPost[];
  activeRateLimits: ActiveRateLimit[];
  activeRateLimitsCount: number;
  activeRateLimitsOffset: number;
  showExpiredRateLimits: boolean;
  showNewUserRateLimits: boolean;
  deletedComments: ModerationComment[];
  deletedCommentsCount: number;
  deletedCommentsOffset: number;
  hideAdminDeletions: boolean;
  hideSelfDeletions: boolean;
  rejectedPosts: ModerationPost[];
  rejectedPostsCount: number;
  rejectedPostsOffset: number;
  rejectedComments: ModerationComment[];
  rejectedCommentsCount: number;
  rejectedCommentsOffset: number;
  postsWithBannedUsers: ModerationPost[];
  postsWithBannedUsersCount: number;
  postsWithBannedUsersOffset: number;
  usersWithBannedUsers: ModerationUser[];
  usersWithBannedUsersCount: number;
  usersWithBannedUsersOffset: number;
  globallyBannedUsers: GloballyBannedUser[];
  globallyBannedUsersCount: number;
  globallyBannedUsersOffset: number;
  showExpiredBans: boolean;
  limit: number;
}

export default function ModerationPageContent(props: Props) {
  const {
    moderatorCommentIds,
    moderatorCommentsCount,
    moderatorCommentsOffset,
    moderatorPosts,
    activeRateLimits,
    activeRateLimitsCount,
    activeRateLimitsOffset,
    showExpiredRateLimits,
    showNewUserRateLimits,
    deletedComments,
    deletedCommentsCount,
    deletedCommentsOffset,
    hideAdminDeletions,
    hideSelfDeletions,
    rejectedPosts,
    rejectedPostsCount,
    rejectedPostsOffset,
    rejectedComments,
    rejectedCommentsCount,
    rejectedCommentsOffset,
    postsWithBannedUsers,
    postsWithBannedUsersCount,
    postsWithBannedUsersOffset,
    usersWithBannedUsers,
    usersWithBannedUsersCount,
    usersWithBannedUsersOffset,
    globallyBannedUsers,
    globallyBannedUsersCount,
    globallyBannedUsersOffset,
    showExpiredBans,
    limit,
  } = props;

  const classes = useStyles(styles);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const rateLimitOptions = { showExpiredRateLimits, showNewUserRateLimits };
  const deletedCommentOptions = { hideAdminDeletions, hideSelfDeletions };
  const globalBanOptions = { showExpiredBans };

  // Fetch full comment data via GraphQL
  const { data: commentsData, loading: commentsLoading } = useQuery(ModeratorCommentsMultiQuery, {
    variables: { commentIds: moderatorCommentIds },
    fetchPolicy: 'cache-first',
    skip: moderatorCommentIds.length === 0,
  });

  const moderatorComments = commentsData?.comments?.results || [];

  const toggleRowExpanded = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };


  const getRateLimitCategoryTag = (category: "static" | "rolling" | "timed") => {
    const tagClass = category === "rolling" ? "bg-grey-300 text-grey-800" :
                     category === "timed" ? "bg-grey-200 text-grey-700" :
                     "bg-grey-100 text-grey-600";

    const tooltips = {
      rolling: "Based on last 20 posts/comments - never expires, updates as contributions change",
      timed: "Based on 30-day window - can expire as time passes",
      static: "Based on total karma - always active while karma condition is met"
    };

    return (
      <span
        className={classNames(
          "ml-1 inline-block rounded-[2px] px-1 py-px align-middle text-[10px] font-semibold uppercase transition-[background-color,color] duration-200",
          tagClass,
        )}
        title={tooltips[category]}
      >
        {category}
      </span>
    );
  };

  const renderContent = (contents: { html?: string }) => {
    if (!contents?.html) return null;
    return <div className={EXPANDED_CONTENT_CLASSES} dangerouslySetInnerHTML={{ __html: contents.html }} />;
  };

  const renderReason = (reason: string | null | undefined) => {
    if (!reason) return '—';
    return (
      <div
        className={REASON_CLASSES}
        dangerouslySetInnerHTML={{ __html: reason }}
      />
    );
  };

  // deletedReason is plain text (not rich text); render it as such to avoid XSS,
  // since it's writable by ordinary members on their own comments.
  const renderPlainTextReason = (reason: string | null | undefined) => {
    if (!reason) return '—';
    return <div className={REASON_CLASSES}>{reason}</div>;
  };

  const renderPagination = (section: string, totalCount: number, currentOffset: number, options: Record<string, boolean> = {}) => {
    const buildPaginationUrl = (page: number) => getModerationListUrl(section, (page - 1) * limit, options);
    const totalPages = Math.ceil(totalCount / limit);
    if (totalPages <= 1) return null;

    const currentPage = Math.floor(currentOffset / limit) + 1;

    return (
      <div className="flex items-center justify-center gap-1.5 p-2.5 text-center">
        {currentPage === 1 ? (
          <span className={PAGE_BUTTON_DISABLED_CLASSES}>First</span>
        ) : (
          <Link to={buildPaginationUrl(1)} className={PAGE_BUTTON_CLASSES} scroll={false}>
            First
          </Link>
        )}
        {currentPage === 1 ? (
          <span className={PAGE_BUTTON_DISABLED_CLASSES}>Previous</span>
        ) : (
          <Link to={buildPaginationUrl(currentPage - 1)} className={PAGE_BUTTON_CLASSES} scroll={false}>
            Previous
          </Link>
        )}
        <span className="mx-1.5 my-0 text-[12px] text-dim">
          Page {currentPage} of {totalPages} ({totalCount} total)
        </span>
        {currentPage >= totalPages ? (
          <span className={PAGE_BUTTON_DISABLED_CLASSES}>Next</span>
        ) : (
          <Link to={buildPaginationUrl(currentPage + 1)} className={PAGE_BUTTON_CLASSES} scroll={false}>
            Next
          </Link>
        )}
        {currentPage >= totalPages ? (
          <span className={PAGE_BUTTON_DISABLED_CLASSES}>Last</span>
        ) : (
          <Link to={buildPaginationUrl(totalPages)} className={PAGE_BUTTON_CLASSES} scroll={false}>
            Last
          </Link>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto my-0 max-w-[1400px] p-4 max-[769px]:p-2">
      <div className="mb-4">
        <h1 className="mb-3 text-[28px] font-semibold text-primary">Moderation Log</h1>
      </div>

      <div className="mb-5 grid grid-cols-[1fr_1fr] gap-4 max-[901px]:grid-cols-[1fr]">
        <div>
          <div className={ESSAY_CLASSES}>
            <h2 className={ESSAY_TITLE_CLASSES}>Moderation Principles and Process</h2>
            <p>LessWrong is trying to cultivate a specific culture. The best pointers towards that culture are the <Link to="/rationality">LessWrong Sequences</Link> and the <Link to="/posts/LbbrnRvc9QwjJeics/new-user-s-guide-to-lesswrong">New User Guide</Link>.</p>
            <p>LessWrong operates under benevolent dictatorship of the Lightcone Infrastructure team, under its current CEO <Link to="/users/habryka4">habryka</Link>. It is not a democracy. For some insight into our moderation philosophy see <Link to="/posts/tscc3e5eujrsEeFN4/well-kept-gardens-die-by-pacifism">"Well Kept Gardens Die By Pacifism"</Link>.</p>
            <p>Norms on the site get developed largely by case-law. I.e. the moderators notice that something is going wrong on the site, then they take some moderation actions to fix this, and in doing so establish some precedent about what will cause future moderation action. There is no comprehensive set of rules you can follow that will guarantee we will not moderate your comments or content. Most of the time we "know it when we see it".</p>
            <p>LessWrong relies heavily on rate-limits in addition to deleting content and banning users. New users start out with some relatively lax rate limits to avoid spamming. Users who get downvoted acquire stricter and stricter rate limits the more they get downvoted.</p>
            <p>Not all moderation on LessWrong is done by the moderators. Authors with enough upvoted content on the site can moderate their own posts.</p>
            <p>Below are some of the top-level posts that explain the moderation guidelines on the site. On the right, you will find recent moderation comments by moderators, showing you examples of what moderator intervention looks like.</p>
            <p>Beyond that, this page will show you all moderation actions and bans taken across the site by anyone, including any deleted content (unless the moderators explicitly deleted it in a way that would hide it from this page, which we do in cases like doxxing).</p>
          </div>

          {/* Moderator Posts */}
          {moderatorPosts.length > 0 && (
            <div className={classNames(ESSAY_CLASSES, "mt-4")}>
              <h2 className={ESSAY_TITLE_CLASSES}>Moderator Posts</h2>
              <ul className="m-0 list-none p-0">
                {moderatorPosts.map((post) => (
                  <li key={post._id} className="mb-2">
                    <a href={postGetPageUrl(post)} className={LINK_CLASSES}>
                      {post.title}
                    </a>
                    {post.postedAt && (
                      <span className="ml-2 text-[12px] text-dim">
                        {new Date(post.postedAt).toLocaleDateString()}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Moderator Comments Feed */}
        <div className="overflow-hidden rounded-[4px] bg-page-active-area-background">
          <h2 className="m-0 bg-panel-default p-3 text-[14px] font-semibold text-primary">Moderator Comments ({moderatorCommentsCount})</h2>
          <div className="px-3 pt-0 pb-3">
            <div className="*:mb-2">
              {commentsLoading ? (
                <Loading />
              ) : moderatorComments && moderatorComments.length > 0 ? (
                moderatorComments.map((comment: any) => (
                  <CommentPool
                    key={comment._id}
                    treeOptions={{
                      post: comment.post || undefined,
                    }}
                    getInitialStates={singleLineInitialStates}
                    comments={[comment]}
                    loadReplies="all"
                  />
                ))
              ) : (
                <div className={EMPTY_CLASSES}>No moderator comments found</div>
              )}
            </div>
            {renderPagination('moderatorComments', moderatorCommentsCount, moderatorCommentsOffset)}
          </div>
        </div>
      </div>

      {/* Auto Rate Limits Table - Can show active or expired */}
      <div className={SECTION_CLASSES}>
        <div className={classNames(SECTION_HEADER_CLASSES, SECTION_HEADER_FLEX_CLASSES)}>
          <span>{showExpiredRateLimits ? 'Expired' : 'Active'} Auto Rate Limits ({activeRateLimitsCount} users)</span>
          <div className="flex items-center gap-2">
            <Link to={getModerationListUrl('activeRateLimits', 0, { ...rateLimitOptions, showNewUserRateLimits: !showNewUserRateLimits })} className={FILTER_CHECKBOX_CLASSES} scroll={false}>
              <input
                type="checkbox"
                checked={showNewUserRateLimits}
                readOnly
              />{' '}
              Show new user rate limits
            </Link>
            <Link
              to={getModerationListUrl('activeRateLimits', 0, { ...rateLimitOptions, showExpiredRateLimits: !showExpiredRateLimits })}
              className={PAGE_BUTTON_CLASSES}
              title={showExpiredRateLimits ? "We only have up-to-date data on expired rate limits from October 1st 2025" : "Switch to view expired rate limits"}
              scroll={false}
            >
              {showExpiredRateLimits ? 'Show Active' : 'Show Expired'}
            </Link>
          </div>
        </div>
        {activeRateLimits.length > 0 ? (
          <>
            <table className={classes.table}>
              <thead>
                <tr>
                  <th className={TH_CLASSES}>User</th>
                  <th className={TH_CLASSES}>Account Age</th>
                  <th className={TH_CLASSES}>Karma</th>
                  <th className={TH_CLASSES}>Posts</th>
                  <th className={TH_CLASSES}>Comments</th>
                  <th className={TH_CLASSES}>Rate Limits</th>
                  <th className={TH_CLASSES}>Trigger Reason</th>
                  <th className={TH_CLASSES}>Triggered</th>
                  <th className={TH_CLASSES}>Condition to Lift</th>
                </tr>
              </thead>
              <tbody>
                {activeRateLimits.map((userRateLimit) => {
                  // Get the most restrictive limit for each action type to display in main row
                  const limitsByAction = userRateLimit.rateLimits.reduce((acc, limit) => {
                    if (!acc[limit.actionType] || limit.itemsPerTimeframe < acc[limit.actionType].itemsPerTimeframe) {
                      acc[limit.actionType] = limit;
                    }
                    return acc;
                  }, {} as Record<string, ActiveRateLimitDetails>);

                  const primaryLimit = Object.values(limitsByAction)[0];

                  // Check if this is a new user (< 5 posts + comments)
                  const isNewUser = (userRateLimit.user?.postCount ?? 0) + (userRateLimit.user?.commentCount ?? 0) < 5;

                  return (
                    <React.Fragment key={userRateLimit.userId}>
                      <tr
                        className={isNewUser && showNewUserRateLimits ? "cursor-pointer opacity-50 [transition:opacity_0.2s,background_0.15s] hover:bg-panel-default hover:opacity-100" : TR_CLASSES}
                        onClick={() => toggleRowExpanded(userRateLimit.userId)}
                      >
                        <td className={TD_CLASSES} data-label="User">
                          {userRateLimit.user ? (
                            <a
                              href={userGetProfileUrl(userRateLimit.user)}
                              className={LINK_CLASSES}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {userRateLimit.user.displayName || 'Anonymous'}
                            </a>
                          ) : (
                            'Unknown'
                          )}
                        </td>
                        <td className={TD_CLASSES} data-label="Account Age">
                          <span className={DATE_CLASSES}>
                            {userRateLimit.user?.createdAt ? new Date(userRateLimit.user.createdAt).toLocaleDateString() : '—'}
                          </span>
                        </td>
                        <td className={TD_CLASSES} data-label="Karma">
                          {userRateLimit.user?.karma ?? 'N/A'}
                        </td>
                        <td className={TD_CLASSES} data-label="Posts">
                          {userRateLimit.user?.postCount ?? 0}
                        </td>
                        <td className={TD_CLASSES} data-label="Comments">
                          {userRateLimit.user?.commentCount ?? 0}
                        </td>
                        <td className={TD_CLASSES} data-label="Rate Limits">
                          <div className="flex flex-wrap items-center gap-2">
                            {Object.values(limitsByAction).map((limit, idx) => (
                              <span key={idx} className="whitespace-nowrap">
                                <strong>{limit.actionType}:</strong> {limit.itemsPerTimeframe}/{limit.timeframeLength}{limit.timeframeUnit[0]}
                                {getRateLimitCategoryTag(limit.rateLimitCategory)}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className={TD_CLASSES} data-label="Trigger Reason">
                          <div className="max-w-[200px] truncate text-[12px] leading-[1.4] **:m-0 **:inline **:p-0 max-[769px]:line-clamp-2 max-[769px]:max-w-none max-[769px]:whitespace-normal [&_br]:hidden [&_li]:not-last:after:whitespace-pre [&_li]:not-last:after:content-['_'] [&_ol]:list-none [&_p]:not-last:after:whitespace-pre [&_p]:not-last:after:content-['_'] [&_ul]:list-none" dangerouslySetInnerHTML={{ __html: primaryLimit.rateLimitMessage }} />
                        </td>
                        <td className={TD_CLASSES} data-label="Triggered">
                          <span className={DATE_CLASSES}>
                            {new Date(primaryLimit.activatedAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className={TD_CLASSES} data-label="Condition to Lift">
                          {showExpiredRateLimits ? (
                            <span className="text-dim">Deactivated</span>
                          ) : primaryLimit.rateLimitCategory === "rolling" ? (
                            <span>Until last 20 posts + comments improve</span>
                          ) : primaryLimit.rateLimitCategory === "timed" ? (
                            <span>Until 30-day window passes</span>
                          ) : (
                            <span>Until karma goes up</span>
                          )}
                        </td>
                      </tr>
                      {expandedRows.has(userRateLimit.userId) && (
                        <tr>
                          <td colSpan={9} className={EXPANDED_CONTENT_CLASSES}>
                            <div className="flex flex-col gap-3">
                              <strong>All Rate Limits:</strong>
                              {userRateLimit.rateLimits.map((limit, idx) => (
                                <div key={idx} className="border-l-[3px] border-primary-main pl-3">
                                  <div className="mb-1">
                                    <strong>{limit.actionType}</strong>: {limit.itemsPerTimeframe} per {limit.timeframeLength} {limit.timeframeUnit}
                                    {getRateLimitCategoryTag(limit.rateLimitCategory)}
                                  </div>
                                  <div
                                    className="mb-1 text-[13px] text-dim"
                                    dangerouslySetInnerHTML={{ __html: limit.rateLimitMessage }}
                                  />
                                  <div className="text-[12px] text-dim italic">
                                    Triggered: {new Date(limit.activatedAt).toLocaleString()}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
            {renderPagination('activeRateLimits', activeRateLimitsCount, activeRateLimitsOffset, rateLimitOptions)}
          </>
        ) : (
          <div className={EMPTY_CLASSES}>
            No {showExpiredRateLimits ? 'expired' : 'active'} rate limits found
          </div>
        )}
      </div>

      {/* Deleted Comments Table */}
      {(deletedComments.length > 0 || hideAdminDeletions || hideSelfDeletions) && (
        <div className={SECTION_CLASSES}>
          <div className={classNames(SECTION_HEADER_CLASSES, SECTION_HEADER_FLEX_CLASSES)}>
            <span>Deleted Comments ({deletedCommentsCount})</span>
            <div className="flex items-center gap-2">
              <Link to={getModerationListUrl('deletedComments', 0, { ...deletedCommentOptions, hideAdminDeletions: !hideAdminDeletions })} className={FILTER_CHECKBOX_CLASSES} scroll={false}>
                <input
                  type="checkbox"
                  checked={hideAdminDeletions}
                  readOnly
                />{' '}
                Hide admin deletions
              </Link>
              <Link to={getModerationListUrl('deletedComments', 0, { ...deletedCommentOptions, hideSelfDeletions: !hideSelfDeletions })} className={FILTER_CHECKBOX_CLASSES} scroll={false}>
                <input
                  type="checkbox"
                  checked={hideSelfDeletions}
                  readOnly
                />{' '}
                Hide self-deletions
              </Link>
            </div>
          </div>
          {deletedComments.length > 0 ? (
          <table className={classes.table}>
            <thead>
              <tr>
                <th className={TH_CLASSES}>Date</th>
                <th className={TH_CLASSES}>Author</th>
                <th className={TH_CLASSES}>Post</th>
                <th className={TH_CLASSES}>Reason</th>
                <th className={TH_CLASSES}>Deleted By</th>
                <th className={TH_CLASSES}>Public</th>
              </tr>
            </thead>
            <tbody>
              {deletedComments.map((comment) => (
                <React.Fragment key={comment._id}>
                  <tr className={TR_CLASSES} onClick={() => toggleRowExpanded(comment._id)}>
                    <td className={TD_CLASSES} data-label="Date">
                      <span className={DATE_CLASSES}>
                        {comment.deletedDate ? new Date(comment.deletedDate).toLocaleDateString() : '—'}
                      </span>
                    </td>
                    <td className={TD_CLASSES} data-label="Author">
                      {comment.user ? (
                        <a href={userGetProfileUrl(comment.user)} className={LINK_CLASSES}>
                          {comment.user.displayName}
                        </a>
                      ) : '—'}
                    </td>
                    <td className={TD_CLASSES} data-label="Post">
                      {comment.post ? (
                        <a href={postGetPageUrl(comment.post)} className={TITLE_LINK_CLASSES}>
                          {comment.post.title}
                        </a>
                      ) : '—'}
                    </td>
                    <td className={TD_CLASSES} data-label="Reason">{renderPlainTextReason(comment.deletedReason)}</td>
                    <td className={TD_CLASSES} data-label="Deleted By">
                      {comment.deletedByUser ? (
                        <a href={userGetProfileUrl(comment.deletedByUser)} className={LINK_CLASSES}>
                          {comment.deletedByUser.displayName}
                        </a>
                      ) : '—'}
                    </td>
                    <td className={TD_CLASSES} data-label="Public">
                      {comment.deletedPublic ? 'Yes' : 'No'}
                    </td>
                  </tr>
                  {expandedRows.has(comment._id) && (
                    <tr>
                      <td colSpan={6}>{renderContent(comment.contents)}</td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
          ) : (
            <div className={EMPTY_CLASSES}>No deleted comments match the current filters</div>
          )}
          {renderPagination('deletedComments', deletedCommentsCount, deletedCommentsOffset, deletedCommentOptions)}
        </div>
      )}

      {/* Rejected Posts Table */}
      {rejectedPosts.length > 0 && (
        <div className={SECTION_CLASSES}>
          <div className={SECTION_HEADER_CLASSES}>Rejected Posts ({rejectedPostsCount})</div>
          <table className={classes.table}>
            <thead>
              <tr>
                <th className={TH_CLASSES}>Date</th>
                <th className={TH_CLASSES}>Title</th>
                <th className={TH_CLASSES}>Author</th>
                <th className={TH_CLASSES}>Reason</th>
              </tr>
            </thead>
            <tbody>
              {rejectedPosts.map((post) => (
                <React.Fragment key={post._id}>
                  <tr className={TR_CLASSES} onClick={() => toggleRowExpanded(post._id)}>
                    <td className={TD_CLASSES} data-label="Date">
                      <span className={DATE_CLASSES}>
                        {post.postedAt ? new Date(post.postedAt).toLocaleDateString() : '—'}
                      </span>
                    </td>
                    <td className={TD_CLASSES} data-label="Title">
                      <a href={postGetPageUrl(post)} className={TITLE_LINK_CLASSES} onClick={(e) => e.stopPropagation()}>
                        {post.title}
                      </a>
                    </td>
                    <td className={TD_CLASSES} data-label="Author">
                      {post.user ? (
                        <a href={userGetProfileUrl(post.user)} className={LINK_CLASSES} onClick={(e) => e.stopPropagation()}>
                          {post.user.displayName}
                        </a>
                      ) : '—'}
                    </td>
                    <td className={classNames(
                      REASON_CLASSES,
                      "px-2.5 py-1.5 text-[13px] leading-[1.4] text-primary max-[769px]:py-1 max-[769px]:pl-1.5 max-[769px]:text-[11px]",
                    )} data-label="Reason">{renderReason(post.rejectedReason)}</td>
                  </tr>
                  {expandedRows.has(post._id) && post.rejectedReason && (
                    <tr>
                      <td colSpan={4}>
                        <div className={EXPANDED_CONTENT_CLASSES} dangerouslySetInnerHTML={{ __html: post.rejectedReason }} />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
          {renderPagination('rejectedPosts', rejectedPostsCount, rejectedPostsOffset)}
        </div>
      )}

      {/* Rejected Comments Table */}
      {rejectedComments.length > 0 && (
        <div className={SECTION_CLASSES}>
          <div className={SECTION_HEADER_CLASSES}>Rejected Comments ({rejectedCommentsCount})</div>
          <table className={classes.table}>
            <thead>
              <tr>
                <th className={TH_CLASSES}>Date</th>
                <th className={TH_CLASSES}>User</th>
                <th className={TH_CLASSES}>Post</th>
                <th className={TH_CLASSES}>Reason</th>
              </tr>
            </thead>
            <tbody>
              {rejectedComments.map((comment) => (
                <React.Fragment key={comment._id}>
                  <tr className={TR_CLASSES} onClick={() => toggleRowExpanded(comment._id)}>
                    <td className={TD_CLASSES} data-label="Date">
                      <span className={DATE_CLASSES}>
                        {comment.postedAt ? new Date(comment.postedAt).toLocaleDateString() : '—'}
                      </span>
                    </td>
                    <td className={TD_CLASSES} data-label="User">
                      {comment.user ? (
                        <a href={userGetProfileUrl(comment.user)} className={LINK_CLASSES} onClick={(e) => e.stopPropagation()}>
                          {comment.user.displayName}
                        </a>
                      ) : '—'}
                    </td>
                    <td className={TD_CLASSES} data-label="Post">
                      {comment.post ? (
                        <a href={postGetPageUrl(comment.post)} className={TITLE_LINK_CLASSES} onClick={(e) => e.stopPropagation()}>
                          {comment.post.title}
                        </a>
                      ) : '—'}
                    </td>
                    <td className={TD_CLASSES} data-label="Reason">{renderReason(comment.rejectedReason)}</td>
                  </tr>
                  {expandedRows.has(comment._id) && (
                    <tr>
                      <td colSpan={4}>
                        <div className="grid grid-cols-[1fr_1fr] gap-8 p-3 max-[769px]:block! max-[769px]:[&>div]:mb-4 max-[769px]:[&>div]:last:mb-0">
                          <div>
                            <strong className="mb-2 block font-semibold">Comment:</strong>
                            {comment.contents?.html ? (
                              <div dangerouslySetInnerHTML={{ __html: comment.contents.html }} />
                            ) : (
                              <span className="text-dim">No content available</span>
                            )}
                          </div>
                          <div>
                            <strong className="mb-2 block font-semibold">Rejection Reason:</strong>
                            {comment.rejectedReason ? (
                              <div
                                className="[&_li]:mb-2 [&_ol]:m-0 [&_ol]:list-none [&_ol]:p-0 [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0"
                                dangerouslySetInnerHTML={{ __html: comment.rejectedReason }}
                              />
                            ) : (
                              <span className="text-dim">No reason provided</span>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
          {renderPagination('rejectedComments', rejectedCommentsCount, rejectedCommentsOffset)}
        </div>
      )}

      {/* Posts with Banned Users Table */}
      {postsWithBannedUsers.length > 0 && (
        <div className={SECTION_CLASSES}>
          <div className={SECTION_HEADER_CLASSES}>Posts with Banned Users ({postsWithBannedUsersCount})</div>
          <table className={classes.table}>
            <thead>
              <tr>
                <th className={TH_CLASSES}>Date</th>
                <th className={TH_CLASSES}>Title</th>
                <th className={TH_CLASSES}>Author</th>
                <th className={TH_CLASSES}>Banned Users</th>
              </tr>
            </thead>
            <tbody>
              {postsWithBannedUsers.map((post) => (
                <tr key={post._id} className={TR_NON_EXPANDABLE_CLASSES}>
                  <td className={TD_CLASSES} data-label="Date">
                    <span className={DATE_CLASSES}>
                      {post.createdAt ? new Date(post.createdAt).toLocaleDateString() : '—'}
                    </span>
                  </td>
                  <td className={TD_CLASSES} data-label="Title">
                    <a href={postGetPageUrl(post)} className={TITLE_LINK_CLASSES}>
                      {post.title}
                    </a>
                  </td>
                  <td className={TD_CLASSES} data-label="Author">
                    {post.user ? (
                      <a href={userGetProfileUrl(post.user)} className={LINK_CLASSES}>
                        {post.user.displayName}
                      </a>
                    ) : '—'}
                  </td>
                  <td className={TD_CLASSES} data-label="Banned Users">
                    <div className="flex flex-wrap gap-1.5">
                      {post.bannedUsers?.map((user) => (
                        <a key={user._id} href={userGetProfileUrl(user)} className={USER_BADGE_CLASSES}>
                          {user.displayName}
                        </a>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {renderPagination('bannedFromPosts', postsWithBannedUsersCount, postsWithBannedUsersOffset)}
        </div>
      )}

      {/* Users with Banned Users Table */}
      {usersWithBannedUsers.length > 0 && (
        <div className={SECTION_CLASSES}>
          <div className={SECTION_HEADER_CLASSES}>Authors with Banned Users ({usersWithBannedUsersCount})</div>
          <table className={classes.table}>
            <thead>
              <tr>
                <th className={TH_CLASSES}>Author</th>
                <th className={TH_CLASSES}>Banned from Frontpage</th>
                <th className={TH_CLASSES}>Banned from Personal Posts</th>
              </tr>
            </thead>
            <tbody>
              {usersWithBannedUsers.map((user) => (
                <tr key={user._id} className={TR_NON_EXPANDABLE_CLASSES}>
                  <td className={TD_CLASSES} data-label="Author">
                    <a href={userGetProfileUrl(user)} className={LINK_CLASSES}>
                      {user.displayName}
                    </a>
                  </td>
                  <td className={TD_CLASSES} data-label="Banned from Frontpage">
                    <div className="flex flex-wrap gap-1.5">
                      {user.bannedFrontpageUsers?.map((bannedUser) => (
                        <a key={bannedUser._id} href={userGetProfileUrl(bannedUser)} className={USER_BADGE_CLASSES}>
                          {bannedUser.displayName}
                        </a>
                      ))}
                    </div>
                  </td>
                  <td className={TD_CLASSES} data-label="Banned from Personal Posts">
                    <div className="flex flex-wrap gap-1.5">
                      {user.bannedPersonalUsers?.map((bannedUser) => (
                        <a key={bannedUser._id} href={userGetProfileUrl(bannedUser)} className={USER_BADGE_CLASSES}>
                          {bannedUser.displayName}
                        </a>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {renderPagination('bannedFromUsers', usersWithBannedUsersCount, usersWithBannedUsersOffset)}
        </div>
      )}

      {/* Globally Banned Users Table */}
      {globallyBannedUsers.length > 0 && (
        <div className={SECTION_CLASSES}>
          <div className={SECTION_HEADER_CLASSES}>
            <span>Globally Banned Users ({globallyBannedUsersCount})</span>
            <Link to={getModerationListUrl('globallyBannedUsers', 0, { showExpiredBans: !showExpiredBans })} className="flex cursor-pointer items-center gap-1 text-[12px] font-normal whitespace-nowrap select-none [&_input]:cursor-pointer" scroll={false}>
              <input
                type="checkbox"
                checked={showExpiredBans}
                readOnly
              />{' '}
              Show expired bans
            </Link>
          </div>
          <table className={classes.table}>
            <thead>
              <tr>
                <th className={TH_CLASSES}>User</th>
                <th className={TH_CLASSES}>Karma</th>
                <th className={TH_CLASSES}>Posts</th>
                <th className={TH_CLASSES}>Comments</th>
                <th className={TH_CLASSES}>Account Creation</th>
                <th className={TH_CLASSES}>Banned Until</th>
              </tr>
            </thead>
            <tbody>
              {globallyBannedUsers.map((user) => {
                // Check if ban is expired (this only matters when showExpiredBans is true)
                const isExpired = user.banned ? new Date(user.banned) <= new Date() : false;

                return (
                  <tr
                    key={user._id}
                    className={isExpired && showExpiredBans ? "opacity-50 [transition:opacity_0.2s,background_0.15s] hover:bg-panel-default hover:opacity-100" : TR_NON_EXPANDABLE_CLASSES}
                  >
                    <td className={TD_CLASSES} data-label="User">
                      <a href={userGetProfileUrl(user)} className={LINK_CLASSES}>
                        {user.displayName}
                      </a>
                    </td>
                    <td className={TD_CLASSES} data-label="Karma">{user.karma ?? '—'}</td>
                    <td className={TD_CLASSES} data-label="Posts">{user.postCount ?? 0}</td>
                    <td className={TD_CLASSES} data-label="Comments">{user.commentCount ?? 0}</td>
                    <td className={TD_CLASSES} data-label="Account Creation">
                      <span className={DATE_CLASSES}>
                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
                      </span>
                    </td>
                    <td className={TD_CLASSES} data-label="Banned Until">
                      <span className={DATE_CLASSES}>
                        {user.banned ? new Date(user.banned).toLocaleDateString() : '—'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {renderPagination('globallyBannedUsers', globallyBannedUsersCount, globallyBannedUsersOffset, globalBanOptions)}
        </div>
      )}
    </div>
  );
}
