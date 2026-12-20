"use client";
import React, { useCallback } from 'react';
import AllPostsPage from '@/components/posts/AllPostsPage';
import { normalizeAllPostsQuery } from '@/components/posts/allPostsQueryParams';
import { useCurrentUser } from '@/components/common/withUser';
import { QueryNormalizerContext } from '@/lib/reactRouterWrapper';

const AllPostsRoute = () => {
  const currentUser = useCurrentUser();
  const normalizeQuery = useCallback(
    (query: Record<string, unknown>) => normalizeAllPostsQuery(query, currentUser),
    [currentUser],
  );

  return <QueryNormalizerContext.Provider value={normalizeQuery}>
    <AllPostsPage />
  </QueryNormalizerContext.Provider>;
};

export default AllPostsRoute;
