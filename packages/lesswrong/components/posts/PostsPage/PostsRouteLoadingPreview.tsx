'use client';
import React from 'react';
import { useSubscribedLocation } from '@/lib/routeUtil';
import PostsPageLoadingPreview from './PostsPageLoadingPreview';

const PostsRouteLoadingPreview = () => {
  const postId = useSubscribedLocation(({ params }) => params._id);
  return <PostsPageLoadingPreview postId={postId} />;
}

export default PostsRouteLoadingPreview;
