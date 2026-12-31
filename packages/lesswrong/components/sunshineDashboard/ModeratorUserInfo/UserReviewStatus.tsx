import React from 'react';
import { Link } from '../../../lib/reactRouterWrapper';
import FormatDate from "../../common/FormatDate";
import UsersNameWrapper from "../../users/UsersNameWrapper";
import AltAccountInfo from "./AltAccountInfo";
import { useUserClientIdsInfo } from '@/components/hooks/useUserClientIdsInfo';

export const UserReviewStatus = ({user}: {
  user: SunshineUsersList
}) => {
  const approvalStatus = user.banned
    ? "Banned"
    : (user.reviewedByUserId && user.snoozedUntilContentCount) ? `Snoozed, ${user.snoozedUntilContentCount}` : "Approved"

  const clientIdsInfo = useUserClientIdsInfo(user._id);
  const firstClientId = clientIdsInfo?.associatedClientIds?.[0];
  return <div className="mt-4 break-all italic">
    {(user.reviewedByUserId && user.reviewedAt)
      ? <div>Reviewed <FormatDate date={user.reviewedAt}/> ago by <UsersNameWrapper documentId={user.reviewedByUserId}/> ({approvalStatus})</div>
      : null 
    }
    {user.banned
      ? <p><em>Banned until <FormatDate format="YYYY-MM-DD" date={user.banned}/></em></p>
      : null 
    }

    {user.allCommentingDisabled && <div>All commenting disabled</div>}
    {user.commentingOnOtherUsersDisabled && <div>Commenting on other users disabled</div>}
    {user.conversationsDisabled && <div>Private messaging disabled</div>}
    {user.postingDisabled && <div>Posting disabled</div>}
    {user.nullifyVotes && <div>Previous votes deleted</div>}
    {user.deleteContent && <div>Content purged</div>}

    {firstClientId?.firstSeenReferrer && <div className="max-h-5 overflow-hidden">Initial referrer: <a href={firstClientId?.firstSeenReferrer}>{firstClientId?.firstSeenReferrer}</a></div>}
    {firstClientId?.firstSeenLandingPage && <div className="max-h-5 overflow-hidden">Initial landing page: <Link to={firstClientId?.firstSeenLandingPage}>{firstClientId?.firstSeenLandingPage}</Link></div>}
    {clientIdsInfo?.altAccountsDetected && <AltAccountInfo user={clientIdsInfo}/>}
    <div className="max-h-5 overflow-hidden">ReCaptcha Rating: {user.signUpReCaptchaRating ?? "no rating"}</div>
  </div>;
}

export default UserReviewStatus;


