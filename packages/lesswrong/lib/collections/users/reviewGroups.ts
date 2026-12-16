import { AUTO_BLOCKED_FROM_SENDING_DMS, FLAGGED_FOR_N_DMS, MANUAL_FLAG_ALERT, MANUAL_NEEDS_REVIEW, MANUAL_RATE_LIMIT_EXPIRED, POTENTIAL_TARGETED_DOWNVOTING, RECEIVED_VOTING_PATTERN_WARNING, reviewTriggerModeratorActions, SNOOZE_EXPIRED, STRICTER_COMMENT_AUTOMOD_RATE_LIMIT, STRICTER_POST_AUTOMOD_RATE_LIMIT, UNREVIEWED_BIO_UPDATE, UNREVIEWED_COMMENT, UNREVIEWED_FIRST_COMMENT, UNREVIEWED_FIRST_POST, UNREVIEWED_MAP_LOCATION_UPDATE, UNREVIEWED_POST, UNREVIEWED_PROFILE_IMAGE_UPDATE, UNREVIEWED_SEQUENCE } from "@/lib/collections/moderatorActions/constants";
import { maybeDate } from "@/lib/utils/dateUtils";
import { objectKeys, type UnionOf } from "@/lib/utils/typeGuardUtils";
import maxBy from "lodash/maxBy";

/**
 * Maps each supermod review group to its priority; a user is assigned to their
 * highest-priority fresh review-trigger group.
 */
const REVIEW_GROUP_TO_PRIORITY = {
  newContent: 6,
  highContext: 5,
  maybeSpam: 4,
  automod: 3,
  snoozeExpired: 2,
  unknown: 1,
} as const satisfies Record<ReviewGroup, number>;

export const REVIEW_GROUPS_IN_PRIORITY_ORDER: readonly ReviewGroup[] = objectKeys(REVIEW_GROUP_TO_PRIORITY)
  .sort((a, b) => REVIEW_GROUP_TO_PRIORITY[b] - REVIEW_GROUP_TO_PRIORITY[a]);

interface ReviewableContent {
  authorIsUnreviewed: boolean;
  rejected?: boolean | null;
  draft?: boolean | null;
  deleted?: boolean | null;
  shortform?: boolean | null;
}

// One definition for queue counts, bulk moderation selectors, and client previews.
export const contentReviewPolicy = {
  pendingField: 'authorIsUnreviewed',
  excludedFields: {
    Posts: ['rejected', 'draft', 'shortform'],
    Comments: ['rejected', 'draft', 'deleted'],
  },
} as const;

export function isAwaitingReview(content: ReviewableContent, collectionName: 'Posts' | 'Comments'): boolean {
  return content[contentReviewPolicy.pendingField] && contentReviewPolicy.excludedFields[collectionName].every(field => !content[field]);
}

export function getPendingContentSelector(collectionName: 'Posts' | 'Comments') {
  return {
    ...Object.fromEntries(contentReviewPolicy.excludedFields[collectionName].map(field => [field, { $ne: true }])),
    [contentReviewPolicy.pendingField]: true,
  };
}

export interface ReviewQueueSortUser {
  _id: string;
  reviewGroup: ReviewGroup | null;
  sunshineFlagged: boolean | null;
  pendingCommentCount: number | null;
  oldestPendingContentAt: Date | string | null;
  reviewedByUserId: string | null;
  postCount: number;
  commentCount: number;
  createdAt: Date | string;
}

/** Used before server pagination and whenever local moderation changes the list. */
export function compareReviewQueueUsers(a: ReviewQueueSortUser, b: ReviewQueueSortUser): number {
  const group = a.reviewGroup ?? 'unknown';
  const groupOrder = REVIEW_GROUP_TO_PRIORITY[b.reviewGroup ?? 'unknown'] - REVIEW_GROUP_TO_PRIORITY[group];
  const flagOrder = Number(!!b.sunshineFlagged) - Number(!!a.sunshineFlagged);
  if (groupOrder || flagOrder) return groupOrder || flagOrder;
  if (group === 'newContent') {
    const commentOrder = Number((b.pendingCommentCount ?? 0) > 0) - Number((a.pendingCommentCount ?? 0) > 0);
    const aTime = a.oldestPendingContentAt ? new Date(a.oldestPendingContentAt).getTime() : Infinity;
    const bTime = b.oldestPendingContentAt ? new Date(b.oldestPendingContentAt).getTime() : Infinity;
    if (commentOrder || aTime !== bTime) return commentOrder || aTime - bTime;
  }
  const reviewerOrder = a.reviewedByUserId === b.reviewedByUserId ? 0
    : !a.reviewedByUserId ? -1 : !b.reviewedByUserId ? 1 : a.reviewedByUserId < b.reviewedByUserId ? -1 : 1;
  return reviewerOrder || b.postCount - a.postCount || b.commentCount - a.commentCount
    || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    || (a._id === b._id ? 0 : a._id < b._id ? 1 : -1);
}

/**
 * Ensures that we don't forget to add new review-trigger moderator action types
 * as explicitly-handled cases in the `getModeratorActionGroup` and
 * `getPrimaryDisplayedModeratorAction` switch statements
 */
export function typeAssertModeratorActionTypeIsNotReviewTrigger(moderatorActionType: Exclude<ModeratorActionType, UnionOf<typeof reviewTriggerModeratorActions>>) {}

export function getModeratorActionGroup(actionType: ModeratorActionType): ReviewGroup {
  switch (actionType) {
    case UNREVIEWED_FIRST_POST:
    case UNREVIEWED_FIRST_COMMENT:
    case UNREVIEWED_POST:
    case UNREVIEWED_COMMENT:
      return 'newContent';
    case POTENTIAL_TARGETED_DOWNVOTING:
    case RECEIVED_VOTING_PATTERN_WARNING:
    case AUTO_BLOCKED_FROM_SENDING_DMS:
    case FLAGGED_FOR_N_DMS:
    case MANUAL_FLAG_ALERT:
    case MANUAL_NEEDS_REVIEW:
    case MANUAL_RATE_LIMIT_EXPIRED:
      return 'highContext';
    case UNREVIEWED_BIO_UPDATE:
    case UNREVIEWED_MAP_LOCATION_UPDATE:
    case UNREVIEWED_PROFILE_IMAGE_UPDATE:
    case UNREVIEWED_SEQUENCE:
      return 'maybeSpam';
    case STRICTER_COMMENT_AUTOMOD_RATE_LIMIT:
    case STRICTER_POST_AUTOMOD_RATE_LIMIT:
      return 'automod'
    case SNOOZE_EXPIRED:
      return 'snoozeExpired';
    default:
      typeAssertModeratorActionTypeIsNotReviewTrigger(actionType);
      return 'unknown';
  }
}

interface ReviewTriggerActionInfo {
  type: ModeratorActionType;
  active: boolean;
  createdAt: Date | string;
}

/**
 * "Fresh" actions are active review-trigger moderator actions created after the
 * user was last removed from the review queue; these determine the review group.
 */
export function getFreshReviewTriggerActions<T extends ReviewTriggerActionInfo>(
  moderatorActions: T[],
  lastRemovedFromReviewQueueAt: Date | string | null | undefined,
): T[] {
  const lastRemovedFromReviewQueueAtTs = maybeDate(lastRemovedFromReviewQueueAt)?.getTime() ?? 0;
  return moderatorActions
    .filter(action => action.active && reviewTriggerModeratorActions.has(action.type))
    .filter(action => new Date(action.createdAt).getTime() > lastRemovedFromReviewQueueAtTs);
}

export function isReviewTriggeredOnlyByContent(
  moderatorActions: ReviewTriggerActionInfo[],
  lastRemovedFromReviewQueueAt: Date | string | null | undefined,
): boolean {
  const fresh = getFreshReviewTriggerActions(moderatorActions, lastRemovedFromReviewQueueAt);
  return fresh.length > 0 && fresh.every(action => getModeratorActionGroup(action.type) === "newContent");
}

export function isReviewTriggeredOnlyByContentOrBio(
  moderatorActions: ReviewTriggerActionInfo[],
  lastRemovedFromReviewQueueAt: Date | string | null | undefined,
): boolean {
  const fresh = getFreshReviewTriggerActions(moderatorActions, lastRemovedFromReviewQueueAt);
  // Triage reads the bio and submissions. Map and profile-image changes still need a human review.
  return fresh.some(action => getModeratorActionGroup(action.type) === "newContent")
    && fresh.every(action => getModeratorActionGroup(action.type) === "newContent" || action.type === UNREVIEWED_BIO_UPDATE);
}

export function getReviewGroupFromActions(
  moderatorActions: ReviewTriggerActionInfo[],
  lastRemovedFromReviewQueueAt: Date | string | null | undefined,
): ReviewGroup {
  const fresh = getFreshReviewTriggerActions(moderatorActions, lastRemovedFromReviewQueueAt);
  const freshModeratorActionGroups = fresh.map(action => getModeratorActionGroup(action.type));
  return maxBy(freshModeratorActionGroups, group => REVIEW_GROUP_TO_PRIORITY[group]) ?? 'unknown';
}

export function getReviewGroupDisplayName(group: ReviewGroup | 'all' | 'posts' | 'classifiedPosts' | 'curation' | 'inbox' | 'reports' | 'tags'): string {
  switch (group) {
    case 'newContent':
      return 'New Content';
    case 'highContext':
      return 'High Context';
    case 'maybeSpam':
      return 'Maybe Spam';
    case 'automod':
      return 'Automod';
    case 'snoozeExpired':
      return 'Snooze Expired';
    case 'unknown':
      return 'Unknown';
    case 'all':
      return 'All';
    case 'posts':
      return 'Posts';
    case 'classifiedPosts':
      return 'Auto-Classified';
    case 'curation':
      return 'Curation';
    case 'inbox':
      return 'Inbox';
    case 'reports':
      return 'Flagged';
    case 'tags':
      return 'Wikitags';
  }
}
