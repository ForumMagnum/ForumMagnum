'use client';
import React from 'react';
import { useForumType } from '@/components/hooks/useForumType';
import { faqPostIdSetting } from '@/lib/instanceSettings';
import PostsPageLoadingPreview from './PostsPageLoadingPreview';

const FaqPageLoadingPreview = () => {
  const { forumType } = useForumType();
  return <PostsPageLoadingPreview postId={faqPostIdSetting.get(forumType)} />;
}

export default FaqPageLoadingPreview;
