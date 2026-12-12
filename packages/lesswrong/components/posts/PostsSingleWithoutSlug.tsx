'use client';
import React from 'react';
import { useApolloClient } from '@apollo/client/react';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import { useLocation } from '@/lib/routeUtil';
import { PostsMinimumInfo } from '@/lib/collections/posts/fragments';
import { postGetPageUrl } from '@/lib/collections/posts/helpers';
import PermanentRedirect from '../common/PermanentRedirect';
import Loading from '../vulcan-core/Loading';
import PostsSingle from './PostsSingle';

const PostsMinimumInfoQuery = gql(`
  query PostsSingleWithoutSlug($documentId: String) {
    post(input: { selector: { documentId: $documentId } }, allowNull: true) {
      result {
        ...PostsMinimumInfo
      }
    }
  }
`);

const PostsSingleWithoutSlug = ({_id}: {_id: string}) => {
  const { location } = useLocation();
  const apolloClient = useApolloClient();
  // Use the copy of the post in the cache if there is one, so that following
  // a link that has no slug doesn't wait on a request before navigating.
  const cachedPost = apolloClient.cache.readFragment<PostsMinimumInfo>({
    fragment: PostsMinimumInfo,
    fragmentName: "PostsMinimumInfo",
    id: 'Post:'+_id,
  });
  const { data, loading } = useQuery(PostsMinimumInfoQuery, {
    variables: { documentId: _id },
    skip: !!cachedPost,
  });
  const post = cachedPost ?? data?.post?.result;

  if (post?.slug) {
    return <PermanentRedirect url={`${postGetPageUrl(post)}${location.search}${location.hash}`}/>;
  } else if (loading) {
    return <Loading/>;
  } else {
    return <PostsSingle _id={_id}/>;
  }
};

export default PostsSingleWithoutSlug;
