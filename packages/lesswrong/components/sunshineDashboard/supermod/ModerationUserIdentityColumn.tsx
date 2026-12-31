'use client';

import React from 'react';
import UsersName from '@/components/users/UsersName';
import ForumIcon from '@/components/common/ForumIcon';
import LWTooltip from '@/components/common/LWTooltip';
import FormatDate from '@/components/common/FormatDate';
import AltAccountInfo from '../ModeratorUserInfo/AltAccountInfo';
import { Link } from '@/lib/reactRouterWrapper';
import ReviewTriggerBadge from './ReviewTriggerBadge';
import { useUserClientIdsInfo } from '@/components/hooks/useUserClientIdsInfo';

const QUALITY_SIGNAL_ROW_CLASSES = "max-w-[200px] truncate text-[12px] text-grey-600 [&_a]:text-primary-main [&_a]:no-underline [&_a]:hover:underline";

const ModerationUserIdentityColumn = ({
  user,
  likelyReviewTrigger,
}: {
  user: SunshineUsersList;
  likelyReviewTrigger: React.ReactNode;
}) => {
  const clientIdsInfo = useUserClientIdsInfo(user._id);
  const firstClientId = clientIdsInfo?.associatedClientIds?.[0];

  return (
    <div className="flex w-[180px] shrink-0 flex-col items-start gap-2">
      <div className="flex items-center gap-2">
        <div className="w-[148px] truncate text-[18px] font-semibold">
          <UsersName user={user} />
        </div>
        <LWTooltip title={user.reviewedByUserId ? "Already reviewed; future content will go live by default" : "Unreviewed; future content will require review before going live"}>
          <ForumIcon icon={user.reviewedByUserId ? "Check" : "Eye"} className="relative top-0.5 h-[13px] text-grey-500" />
        </LWTooltip>
      </div>
      <div className="w-[180px] truncate text-[14px] text-grey-600">
        {user.email}
      </div>
      <div className="flex items-center gap-2 text-[14px]">
        {likelyReviewTrigger && (
          <ReviewTriggerBadge badge={likelyReviewTrigger} />
        )}
        <div className="mb-0.5 text-grey-600">
          <FormatDate date={user.createdAt} />
        </div>
        <div className="mb-0.5 text-grey-600">
          {user.karma} karma
        </div>
      </div>
      {firstClientId?.firstSeenReferrer && (
        <div className={QUALITY_SIGNAL_ROW_CLASSES}>
          <LWTooltip title={firstClientId.firstSeenReferrer} inlineBlock={false}>
            <span>
              Referrer: <a href={firstClientId.firstSeenReferrer} target="_blank" rel="noopener noreferrer">{firstClientId.firstSeenReferrer}</a>
            </span>
          </LWTooltip>
        </div>
      )}
      {firstClientId?.firstSeenLandingPage && (
        <div className={QUALITY_SIGNAL_ROW_CLASSES}>
          <LWTooltip title={firstClientId.firstSeenLandingPage} inlineBlock={false}>
            <span>
              Landing: <Link to={firstClientId.firstSeenLandingPage}>{firstClientId.firstSeenLandingPage}</Link>
            </span>
          </LWTooltip>
        </div>
      )}
      {clientIdsInfo?.altAccountsDetected && (
        <div className="text-[12px] text-grey-600">
          <AltAccountInfo user={clientIdsInfo} />
        </div>
      )}
    </div>
  );
};

export default ModerationUserIdentityColumn;
