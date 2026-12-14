import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import ForumDropdown from '@/components/common/ForumDropdown';
import ModerationSectionTitle from './ModerationSectionTitle';
import { isUserListSort, USER_LIST_SORT_OPTIONS, type UserListSort } from './userListSort';

const styles = defineStyles('ModerationUserSortSelect', (theme: ThemeType) => ({
  root: {
    ...theme.typography.commentStyle,
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '16px 20px',
  },
}));

const ModerationUserSortSelect = ({ userSort, onChange }: {
  userSort: UserListSort;
  onChange: (userSort: UserListSort) => void;
}) => {
  const classes = useStyles(styles);

  const handleSelect = (newSort: string) => {
    if (!isUserListSort(newSort)) {
      throw new Error(`Unknown user list sort: ${newSort}`);
    }
    onChange(newSort);
  };

  return (
    <div className={classes.root}>
      <ModerationSectionTitle>Sort</ModerationSectionTitle>
      <ForumDropdown value={userSort} options={USER_LIST_SORT_OPTIONS} onSelect={handleSelect} />
    </div>
  );
};

export default ModerationUserSortSelect;
