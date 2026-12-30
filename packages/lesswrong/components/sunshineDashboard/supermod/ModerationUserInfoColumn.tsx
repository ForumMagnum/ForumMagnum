'use client';

import React from 'react';
import classNames from 'classnames';
import ModerationUserIdentityColumn from './ModerationUserIdentityColumn';
import ModerationUserStatsColumn from './ModerationUserStatsColumn';
import ModerationUserBioColumn from './ModerationUserBioColumn';
import ModeratorNotes from './ModeratorNotes';
import { getPrimaryDisplayedModeratorAction, partitionModeratorActions } from './groupings';
import UserAutoRateLimitsDisplay from '../ModeratorUserInfo/UserAutoRateLimitsDisplay';
import type { InboxAction } from './inboxReducer';

const ModerationUserInfoColumn = ({
  user,
  posts,
  comments,
  currentUser,
  dispatch,
}: {
  user: SunshineUsersList;
  posts: SunshinePostsList[];
  comments: CommentsListWithParentMetadata[];
  currentUser: UsersCurrent;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
}) => {
  const { fresh: freshModeratorActions } = partitionModeratorActions(user);
  const likelyReviewTrigger = [...new Set(freshModeratorActions.map(action => getPrimaryDisplayedModeratorAction(action.type)))].reverse().at(0);

  return (
    <div className={classNames(
      "flex grow flex-col gap-4 overflow-auto border-b border-grey-alpha/20 bg-grey-50 px-3.5 py-3",
      // Let a long bio shrink; scroll the header if the rest overflows
      "min-h-0",
    )}>
      <ModerationUserIdentityColumn user={user} likelyReviewTrigger={likelyReviewTrigger} />
      <ModeratorNotes user={user} currentUser={currentUser} dispatch={dispatch} />

      <ModerationUserStatsColumn user={user} posts={posts} comments={comments} />
      <UserAutoRateLimitsDisplay user={user} showKarmaMeta={true} />
      <ModerationUserBioColumn user={user} />
    </div>
  );
};

export default ModerationUserInfoColumn;
