import React from 'react';
import ForumDropdown from '@/components/common/ForumDropdown';
import ModerationSectionTitle from './ModerationSectionTitle';
import { isUserListSort, USER_LIST_SORT_OPTIONS, type UserListSort } from './userListSort';

const ModerationUserSortSelect = ({ userSort, onChange }: {
  userSort: UserListSort;
  onChange: (userSort: UserListSort) => void;
}) => {
  const handleSelect = (newSort: string) => {
    if (!isUserListSort(newSort)) {
      throw new Error(`Unknown user list sort: ${newSort}`);
    }
    onChange(newSort);
  };

  return (
    <div className="flex items-center gap-3 px-5 py-4">
      <ModerationSectionTitle>Sort</ModerationSectionTitle>
      <ForumDropdown value={userSort} options={USER_LIST_SORT_OPTIONS} onSelect={handleSelect} />
    </div>
  );
};

export default ModerationUserSortSelect;
