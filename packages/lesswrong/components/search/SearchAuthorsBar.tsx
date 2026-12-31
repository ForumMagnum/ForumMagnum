import React from 'react';
import { useStyles } from '@/components/hooks/useStyles';
import ErrorBoundary from '../common/ErrorBoundary';
import { maxSearchFilterIds } from '@/lib/search/searchFilters';
import { SearchAuthorPill, SearchFilterPills, searchPickerFieldStyles } from './SearchFilterPills';
import dynamic from 'next/dynamic';

const UsersSearchAutoComplete = dynamic(() => import('./UsersSearchAutoComplete'), { ssr: false });

const SearchAuthorsBar = ({authorIds, onChange}: {
  authorIds: string[],
  onChange: (authorIds: string[]) => void,
}) => {
  const fieldClasses = useStyles(searchPickerFieldStyles);
  const add = (userId: string) => {
    if (!authorIds.includes(userId)) onChange([...authorIds, userId]);
  };
  const remove = (userId: string) => onChange(authorIds.filter(id => id !== userId));
  return <div className="flex min-w-0 flex-col gap-1.5" role="group" aria-label="Author">
    {!!authorIds.length && <SearchFilterPills label="Selected authors">
      {authorIds.map(userId => <SearchAuthorPill key={userId} userId={userId} onRemove={remove} />)}
    </SearchFilterPills>}
    {authorIds.length < maxSearchFilterIds && <ErrorBoundary>
      <div className={fieldClasses.field}>
        <UsersSearchAutoComplete clickAction={add} label="Filter by author" disableUnderline />
      </div>
    </ErrorBoundary>}
  </div>;
};

export default SearchAuthorsBar;
