import sortBy from 'lodash/sortBy';
import { UNREVIEWED_COMMENT, UNREVIEWED_FIRST_COMMENT, UNREVIEWED_FIRST_POST, UNREVIEWED_POST } from '@/lib/collections/moderatorActions/constants';
import { compareReviewQueueUsers } from '@/lib/collections/users/reviewGroups';
import { TupleSet, type UnionOf } from '@/lib/utils/typeGuardUtils';
import { getBrowserLocalStorage, safeStorageGetItem, safeStorageSetItem } from '@/components/editor/localStorageHandlers';
import { getGroupAssignmentActionType } from './groupings';

const userListSorts = new TupleSet(['reviewQueue', 'rejections'] as const);
export type UserListSort = UnionOf<typeof userListSorts>;

export const USER_LIST_SORT_LABELS: Record<UserListSort, string> = {
  reviewQueue: 'Default',
  rejections: 'Rejections / content',
};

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

function getUnrejectedContentTriggerRank(user: SunshineUsersList): number {
  if (user.rejectedContentCount) return 2;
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

function getRejectedContentCount(user: SunshineUsersList): number {
  return user.rejectedContentCount ?? 0;
}

export function sortUsers(users: SunshineUsersList[], userSort: UserListSort): SunshineUsersList[] {
  const reviewQueueOrder = [...users].sort(compareReviewQueueUsers);
  if (userSort === 'reviewQueue') return reviewQueueOrder;
  return sortBy(reviewQueueOrder, [getUnrejectedContentTriggerRank, getRejectedContentCount]);
}
