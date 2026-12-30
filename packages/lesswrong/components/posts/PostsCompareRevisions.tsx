"use client";

import React from 'react';
import classNames from 'classnames';
import { useLocation } from '../../lib/routeUtil';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import CompareRevisions from "../revisions/CompareRevisions";
import PostsPagePostHeader from "./PostsPage/PostsPagePostHeader";
import RevisionComparisonNotice from "../revisions/RevisionComparisonNotice";
import LoadingOrErrorPage from "../common/LoadingOrErrorPage";
import ErrorPage from "../common/ErrorPage";

const RevisionHistoryEntryMultiQuery = gql(`
  query multiRevisionPostsCompareRevisionsQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {
    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...RevisionHistoryEntry
      }
      totalCount
    }
  }
`);

const PostsWithNavigationQuery = gql(`
  query PostsCompareRevisions($documentId: String, $sequenceId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...PostsWithNavigation
      }
    }
  }
`);

const PostsCompareRevisions = ({postId, slug}: {postId: string, slug: string}) => {
  const { query } = useLocation();
  const versionBefore = query.before;
  const versionAfter = query.after;
  
  // Load the post, just for the current title
  const { loading: loadingPost, error: postError, data } = useQuery(PostsWithNavigationQuery, {
    variables: { documentId: postId, sequenceId: null },
  });
  const post = data?.post?.result;
  
  // Load the after- revision
  const { data: dataRevisionHistoryEntry, error: revisionError, loading: loadingRevision } = useQuery(RevisionHistoryEntryMultiQuery, {
    variables: {
      selector: { revisionByVersionNumber: { documentId: postId, version: versionAfter } },
      limit: 10,
      enableTotal: false,
    },
    skip: !versionAfter,
    notifyOnNetworkStatusChange: true,
  });

  const revisionResults = dataRevisionHistoryEntry?.revisions?.results;
  
  if (!post) {
    return <LoadingOrErrorPage loading={loadingPost} error={postError} />
  }
  if (!revisionResults) {
    return <LoadingOrErrorPage loading={loadingRevision} error={revisionError} />
  }
  if (!revisionResults.length) {
    return <ErrorPage error="Revision not found or you do not have access"/>
  }

  const revision = revisionResults[0];
  
  return <div className={classNames(
    "mx-auto",
    // this necessary in both friendly and non-friendly UI to prevent Comment Permalinks from overflowing the page
    "max-w-post-column",
  )}>
    <PostsPagePostHeader post={post}/>
    
    <RevisionComparisonNotice before={versionBefore} after={versionAfter} />
    
    <div>
      <CompareRevisions
        collectionName="Posts" fieldName="contents"
        documentId={postId}
        versionBefore={versionBefore}
        versionAfter={versionAfter}
        revisionAfter={revision}
      />
    </div>
  </div>;
}

export default PostsCompareRevisions;


