import React from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';

import classNames from 'classnames';
import withErrorBoundary from '../common/withErrorBoundary'

import { Link } from '../../lib/reactRouterWrapper';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import type { CommentTreeOptions } from '../comments/commentTree';
import { isFriendlyUI } from '@/themes/forumTheme';
import { useRecentDiscussionThread } from './useRecentDiscussionThread';
import { useRecentDiscussionViewTracking } from './useRecentDiscussionViewTracking';
import PostsGroupDetails from "../posts/PostsGroupDetails";
import PostsItemMeta from "../posts/PostsItemMeta";
import CommentPool from "../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../comments/CommentPool/standardInitialStates";
import PostsHighlight from "../posts/PostsHighlight";
import PostActionsButton from "../dropdowns/posts/PostActionsButton";

const RecentDiscussionThread = ({
  post,
  comments,
  refetch,
  expandAllThreads: initialExpandAllThreads,
  maxLengthWords,
  smallerFonts,
  cardStyle,
  commentTreeOptions = {},
  dismissCallback = () => {},
}: {
  post: PostsRecentDiscussion|PostsListWithVotes,
  comments?: Array<CommentsList>,
  refetch: () => void,
  expandAllThreads?: boolean,
  maxLengthWords?: number,
  smallerFonts?: boolean,
  cardStyle?: boolean,
  commentTreeOptions?: CommentTreeOptions,
  dismissCallback?: () => void,
}) => {
  const {
    isSkippable,
    showHighlight,
    expandAllThreads,
    lastVisitedAt,
    treeOptions,
  } = useRecentDiscussionThread({
    post,
    comments,
    refetch,
    commentTreeOptions,
    initialExpandAllThreads,
  });

  const viewTrackingRef = useRecentDiscussionViewTracking({
    documentId: post._id,
    documentType: 'post',
  });

  if (isSkippable) {
    return null
  }

  const highlightClasses = classNames("overflow-hidden", post.commentCount === null && "pb-4");
  return (
    <div ref={viewTrackingRef} className={classNames(
      "relative mb-8 min-h-[58px] rounded-sm bg-panel-recent-discussion-thread shadow-default backdrop-filter-none dark:backdrop-blur-[10px]",
      cardStyle && "RecentDiscussionThread-cardStyle border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))]",
    )}>
      <div className="mb-1 rounded-sm px-4 pt-[18px] max-sm:px-3.5 max-sm:pt-4 [.RecentDiscussionThread-cardStyle_&]:px-3 [.RecentDiscussionThread-cardStyle_&]:pt-3">
        <div className="pb-2.5 type-post">
          {post.group && <PostsGroupDetails post={post} documentId={post.group._id} inRecentDiscussion={true} />}
          <div className="flex">
            <Link to={postGetPageUrl(post)} className={classNames(
              "type-display2 mt-0 mb-2 block grow type-post",
              smallerFonts ? "text-[1.5rem] leading-[1.5em]" : "text-[2rem]",
            )} eventProps={{intent: 'expandPost'}}>
              {post.title}
            </Link>
            <div className="-mt-2 -mr-2 opacity-20 hover:opacity-40 [&_.PostActionsButton-icon]:text-[1.5em]">
              <PostActionsButton post={post} autoPlace vertical />
            </div>
          </div>
          <div className={classNames("cursor-pointer", smallerFonts && "[&_.PostsItemMeta-info]:text-[1rem]")} onClick={showHighlight}>
            <PostsItemMeta post={post} hideTags={!isFriendlyUI()}/>
          </div>
        </div>
        <div className={highlightClasses}>
          <PostsHighlight post={post} maxLengthWords={maxLengthWords ?? lastVisitedAt ? 50 : 170} smallerFonts={smallerFonts} />
        </div>
      </div>
      <div className="mx-1 pb-px [.RecentDiscussionThread-cardStyle_&]:mr-0">
        <div className="mt-3 mb-2 ml-3 max-md:mx-0 max-md:mb-0 [.RecentDiscussionThread-cardStyle_&]:mr-0 [.RecentDiscussionThread-cardStyle_&]:ml-2">
          <CommentPool
            comments={comments ?? undefined}
            treeOptions={treeOptions}
            getInitialStates={standardInitialStates({
              startTruncated: true,
              condensed: true,
              expandNewComments: false,
            })}
            expandAll={expandAllThreads}
            nestingLevel={cardStyle ? 2 : 1}
          />
        </div>
      </div>
    </div>
  )
};

export default registerComponent(
  'RecentDiscussionThread', RecentDiscussionThread, {
    hocs: [withErrorBoundary],
    areEqual: {
      post: (before, after) => (before?._id === after?._id),
      refetch: "ignore",
    },
  }
);

