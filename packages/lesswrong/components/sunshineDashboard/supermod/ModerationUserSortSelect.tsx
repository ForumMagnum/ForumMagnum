import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import ModerationSectionTitle from './ModerationSectionTitle';
import { isUserListSort, USER_LIST_SORT_LABELS, type UserListSort } from './userListSort';
import { objectKeys } from '@/lib/utils/typeGuardUtils';

const styles = defineStyles('ModerationUserSortSelect', (theme: ThemeType) => ({
  root: {
    ...theme.typography.commentStyle,
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '16px 20px',
  },
  select: {
    ...theme.typography.commentStyle,
    flex: 1,
    minWidth: 0,
    padding: 4,
    fontSize: 13,
  },
}));

const ModerationUserSortSelect = ({ userSort, onChange, disabled }: {
  userSort: UserListSort;
  onChange: (userSort: UserListSort) => Promise<void>;
  disabled: boolean;
}) => {
  const classes = useStyles(styles);

  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newSort = event.target.value;
    if (!isUserListSort(newSort)) {
      throw new Error(`Unknown user list sort: ${newSort}`);
    }
    void onChange(newSort);
  };

  return (
    <div className={classes.root}>
      <ModerationSectionTitle>Sort</ModerationSectionTitle>
      <select className={classes.select} aria-label="Sort users" value={userSort} onChange={handleChange} disabled={disabled}>
        {objectKeys(USER_LIST_SORT_LABELS).map(sort => <option key={sort} value={sort}>{USER_LIST_SORT_LABELS[sort]}</option>)}
      </select>
    </div>
  );
};

export default ModerationUserSortSelect;
