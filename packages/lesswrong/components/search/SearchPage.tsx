"use client";
import React from 'react';
import { useSearch } from './useSearch';
import SearchLayout from './SearchLayout';

const SearchPage = () => {
  const search = useSearch('page');
  return <SearchLayout search={search} presentation="page" autoFocus />;
};

export default SearchPage;
