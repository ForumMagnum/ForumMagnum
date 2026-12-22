'use client';
import React from 'react';
import { removeUrlParameters, useLocation } from '@/lib/routeUtil';
import PermanentRedirect from "../common/PermanentRedirect";
import PostsPageWrapper from "./PostsPage/PostsPageWrapper";
import { isE2E } from '@/lib/executionEnvironment';

// An analytics tag that the feed's post dialog used to put in the address bar,
// and so in links that were shared from there. Nothing reads it.
const unwantedPostQueryParams = ["from"];

const PostsSingle = ({_id, slug}: {
  _id: string
  slug?: string
}) => {
  const { query, url } = useLocation();
  const version = query?.revision;

  if (!slug) {
    // If only an ID is present, heuristically determine whether there's actually a slug
    // in the ID slot and redirect
    if (((_id.length !== 17 && _id.length !== 24) || _id.includes("-")) && !isE2E) {
      return <PermanentRedirect status={307} url={'/posts/slug/' + _id}/>
    }
  }

  const urlWithoutUnwantedParams = removeUrlParameters(url, unwantedPostQueryParams);
  if (urlWithoutUnwantedParams !== url) {
    return <PermanentRedirect url={urlWithoutUnwantedParams}/>
  }

  return <PostsPageWrapper documentId={_id} sequenceId={null} version={version} />
};

export default PostsSingle;
