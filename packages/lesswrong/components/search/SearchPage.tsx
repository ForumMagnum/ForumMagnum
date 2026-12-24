"use client";
import React from 'react';
import { useSearch } from './useSearch';
import SearchLayout from './SearchLayout';
import type { SearchResultsPageLoaded } from './searchResultsRequest';

const SearchPage = ({firstResultsPage}: {
  firstResultsPage: SearchResultsPageLoaded | null,
}) => {
  const search = useSearch('page', firstResultsPage);
  return <SearchLayout search={search} presentation="page" autoFocus />;
};

export default SearchPage;
