'use client';

import React from 'react';
import classNames from 'classnames';
import ForumIcon from '@/components/common/ForumIcon';
import ContentSummary from './ContentSummary';
import Row from '@/components/common/Row';

const ICON_CLASSES = "relative top-0.5 h-[13px] text-grey-500";

const ModerationUserStatsColumn = ({
  user,
  posts,
  comments,
}: {
  user: SunshineUsersList;
  posts: SunshinePostsList[];
  comments: CommentsListWithParentMetadata[];
}) => {
  return (
    <div className="mt-2 flex min-w-0 flex-col gap-4">
      <Row justifyContent="flex-start">
        <div className="flex shrink-0 items-center gap-2 text-[13px] text-grey-600">
          <span className={classNames("flex items-start", !user.usersContactedBeforeReview?.length && "opacity-50")}>
            <ForumIcon icon="Email" className={ICON_CLASSES} />
            {user.usersContactedBeforeReview?.length ?? 0}
          </span>
          <span className={classNames("flex items-start", !user.rejectedContentCount && "opacity-50")}>
            <ForumIcon icon="NotInterested" className={ICON_CLASSES} />
            {user.rejectedContentCount}
          </span>
        </div>
        <div className={classNames(
          "mb-0.5 flex items-center gap-1 text-[13px]",
          !user.bigUpvoteCount && !user.smallUpvoteCount && !user.smallDownvoteCount && !user.bigDownvoteCount && "opacity-30",
        )}>
          <span className="ml-1">Votes:</span>
          <span className="mx-1 rounded-[50%] font-semibold text-primary-dark">
            {user.bigUpvoteCount ?? 0}
          </span>
          <span className="mx-1 rounded-[50%] text-primary-dark opacity-75">
            {user.smallUpvoteCount ?? 0}
          </span>
          <span className="mx-1 rounded-[50%] text-error-dark opacity-75">
            {user.smallDownvoteCount ?? 0}
          </span>
          <span className="mx-1 rounded-[50%] font-semibold text-error-dark">
            {user.bigDownvoteCount ?? 0}
          </span>
        </div>
      </Row>
      {(posts.length > 0 || comments.length > 0) && (
        <ContentSummary user={user} posts={posts} comments={comments} />
      )}
    </div>
  );
};

export default ModerationUserStatsColumn;
