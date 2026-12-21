import sortBy from 'lodash/sortBy';
import { UNREVIEWED_COMMENT, UNREVIEWED_FIRST_COMMENT, UNREVIEWED_FIRST_POST, UNREVIEWED_POST } from '@/lib/collections/moderatorActions/constants';
import { compareReviewQueueUsers } from '@/lib/collections/users/reviewGroups';
import { TupleSet, type UnionOf } from '@/lib/utils/typeGuardUtils';
import { getBrowserLocalStorage, safeStorageGetItem, safeStorageSetItem } from '@/components/editor/localStorageHandlers';
import type { SettingsOption } from '@/lib/collections/posts/dropdownOptions';
import { getGroupAssignmentActionType } from './groupings';

const userListSorts = new TupleSet(['reviewQueue', 'rejections'] as const);
export type UserListSort = UnionOf<typeof userListSorts>;

export const USER_LIST_SORT_OPTIONS: Record<UserListSort, SettingsOption> = {
  reviewQueue: {
    label: 'Oldest first',
    tooltip: 'Flagged users first, then those with pending comments, then longest-waiting',
  },
  rejections: {
    label: 'Fewest rejections',
    tooltip: 'Fewest rejected posts and comments first. Among users with none, first-timers come first',
  },
};

export interface UserListOrdering {
  userSort: UserListSort;
  loadedRejectedContentCounts: Record<string, number>;
}

interface RejectionsSortEntry {
  user: SunshineUsersList;
  tier: number;
  rejectedContentCount: number;
}

const STORAGE_KEY = 'supermod.userListSort';

export function isUserListSort(value: string): value is UserListSort {
  return userListSorts.has(value);
}

export function getStoredUserListSort(): UserListSort {
  const storedSort = safeStorageGetItem(getBrowserLocalStorage(), STORAGE_KEY);
  return storedSort && isUserListSort(storedSort) ? storedSort : 'reviewQueue';
}

export function storeUserListSort(userSort: UserListSort) {
  safeStorageSetItem(getBrowserLocalStorage(), STORAGE_KEY, userSort);
}

function getRejectionsSortTier(user: SunshineUsersList, rejectedContentCount: number): number {
  if (rejectedContentCount > 0) return 2;
  switch (getGroupAssignmentActionType(user)) {
    case UNREVIEWED_FIRST_POST:
    case UNREVIEWED_FIRST_COMMENT:
      return 0;
    case UNREVIEWED_POST:
    case UNREVIEWED_COMMENT:
      return 1;
    default:
      return 2;
  }
}

function getRejectionsSortEntry(user: SunshineUsersList, loadedRejectedContentCounts: Record<string, number>): RejectionsSortEntry {
  const rejectedContentCount = loadedRejectedContentCounts[user._id];
  if (rejectedContentCount === undefined) {
    throw new Error(`User ${user._id} is in the moderation queue without a loaded rejected content count`);
  }
  return { user, tier: getRejectionsSortTier(user, rejectedContentCount), rejectedContentCount };
}

export function sortUsers(users: SunshineUsersList[], { userSort, loadedRejectedContentCounts }: UserListOrdering): SunshineUsersList[] {
  const reviewQueueOrder = [...users].sort(compareReviewQueueUsers);
  if (userSort === 'reviewQueue') return reviewQueueOrder;
  const entries = reviewQueueOrder.map(user => getRejectionsSortEntry(user, loadedRejectedContentCounts));
  return sortBy(entries, ['tier', 'rejectedContentCount']).map(({ user }) => user);
}
