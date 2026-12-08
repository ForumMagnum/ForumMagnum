"use client";
import React from 'react';
import { useIsAboveBreakpoint } from '@/components/hooks/useScreenWidth';
import { useSearch } from './useSearch';
import SearchLayout, { SearchFilterTab } from './SearchLayout';

const SearchPage = () => {
  const search = useSearch('page');
  const isDesktop = useIsAboveBreakpoint('md');
  return <SearchLayout search={search} autoFocus compact={false} scrollsInside={false}
    searchBoxStart={isDesktop && <SearchFilterTab panel={search.filterPanel} />} />;
};

export default SearchPage;
