'use client';

import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import ModerationUserIdentityColumn from './ModerationUserIdentityColumn';
import ModerationUserStatsColumn from './ModerationUserStatsColumn';
import ModerationUserBioColumn from './ModerationUserBioColumn';
import ModeratorNotes from './ModeratorNotes';
import { getPrimaryDisplayedModeratorAction, partitionModeratorActions } from './groupings';
import UserAutoRateLimitsDisplay from '../ModeratorUserInfo/UserAutoRateLimitsDisplay';
import type { InboxAction } from './inboxReducer';
import TargetedDownvotingSummary from './TargetedDownvotingSummary';
import { POTENTIAL_TARGETED_DOWNVOTING } from '@/lib/collections/moderatorActions/constants';

const styles = defineStyles('ModerationUserInfoColumn', (theme: ThemeType) => ({
  header: {
    padding: '12px 14px',
    borderBottom: theme.palette.border.normal,
    backgroundColor: theme.palette.grey[50],
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    flexGrow: 1,
    // Let a long bio shrink; scroll the header if the rest overflows
    minHeight: 0,
    overflow: 'auto',
    ...theme.typography.commentStyle,
  },
  rightSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    flex: 1,
  },
}));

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
  const classes = useStyles(styles);
  const { fresh: freshModeratorActions } = partitionModeratorActions(user);
  const likelyReviewTrigger = [...new Set(freshModeratorActions.map(action => getPrimaryDisplayedModeratorAction(action.type)))].reverse().at(0);
  const targetedDownvotingAction = freshModeratorActions.find(action => action.type === POTENTIAL_TARGETED_DOWNVOTING);

  return (
    <div className={classes.header}>
      <ModerationUserIdentityColumn user={user} likelyReviewTrigger={likelyReviewTrigger} />
      <ModeratorNotes user={user} currentUser={currentUser} dispatch={dispatch} />

      <ModerationUserStatsColumn user={user} posts={posts} comments={comments} />
      {targetedDownvotingAction && <TargetedDownvotingSummary moderatorActionId={targetedDownvotingAction._id} />}
      <UserAutoRateLimitsDisplay user={user} showKarmaMeta={true} />
      <ModerationUserBioColumn user={user} />
    </div>
  );
};

export default ModerationUserInfoColumn;
