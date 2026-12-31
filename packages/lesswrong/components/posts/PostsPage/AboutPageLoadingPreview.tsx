'use client';
import React from 'react';
import { useForumType } from '@/components/hooks/useForumType';
import { aboutPostIdSetting } from '@/lib/instanceSettings';
import PostsPageLoadingPreview from './PostsPageLoadingPreview';

const AboutPageLoadingPreview = () => {
  const { forumType } = useForumType();
  return <PostsPageLoadingPreview postId={aboutPostIdSetting.get(forumType)} />;
}

export default AboutPageLoadingPreview;
