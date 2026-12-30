import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { forumSelect } from '../../../lib/forumTypeUtils';
import { autoCommentRateLimits, autoPostRateLimits } from '../../../lib/rateLimits/constants';
import { getDownvoteRatio, getStrictestActiveRateLimitNames as getStrictestActiveRateLimits } from '../../../lib/rateLimits/utils';
import StarIcon from '@/lib/vendor/@material-ui/icons/src/Star';
import StarBorderIcon from '@/lib/vendor/@material-ui/icons/src/StarBorder';
import MetaInfo from "../../common/MetaInfo";
import LWTooltip from "../../common/LWTooltip";
import ForumIcon from '@/components/common/ForumIcon';
import classNames from 'classnames';

const ICON_CLASSES = "relative top-0.5 mr-1 size-4 text-grey-500";

export const recentKarmaTooltip = (user: SunshineUsersList) => {
  return <div>
      <div>Recent Karma</div>
      <div><em>{user.recentKarmaInfo.last20Karma} karma from last 20 posts/comments</em></div>
      <div><em>{user.recentKarmaInfo.last20PostKarma} karma from last 20 posts</em></div>
      <div><em>{user.recentKarmaInfo.last20CommentKarma} karma from last 20 comments</em></div>
      <div><em>{user.recentKarmaInfo.lastMonthKarma} karma from last month</em></div>
    </div>
}

export const downvoterTooltip = (user: SunshineUsersList) => {
  return <div>
    <div>Recent Downvoters</div>
    <div><em>{user.recentKarmaInfo.downvoterCount} downvoters from last 20 posts/comments</em></div>
    <div><em>{user.recentKarmaInfo.lastMonthDownvoterCount} downvoters in the last month</em></div>
    <div><em>{user.recentKarmaInfo.postDownvoterCount} downvoters on last 20 posts</em></div>
    <div><em>{user.recentKarmaInfo.commentDownvoterCount} downvoters on last 20 comments</em></div>
  </div>
}


export const UserAutoRateLimitsDisplay = ({user, showKarmaMeta = false, absolute, hideIfNoVotes = true}: {
  user: SunshineUsersList,
  showKarmaMeta?: boolean,
  absolute?: boolean,
  hideIfNoVotes?: boolean
}) => {
  const { forumType } = useForumType();
  const roundedDownvoteRatio = Math.round(getDownvoteRatio(user) * 100)
  const allRateLimits = [...forumSelect(autoPostRateLimits, forumType), ...forumSelect(autoCommentRateLimits, forumType)]
  const strictestRateLimits = getStrictestActiveRateLimits(user, allRateLimits);

  const totalReceivedVotes = (
    (user.smallUpvoteReceivedCount ?? 0) +
    (user.bigUpvoteReceivedCount ?? 0) +
    (user.smallDownvoteReceivedCount ?? 0) +
    (user.bigDownvoteReceivedCount ?? 0)
  );

  if (totalReceivedVotes === 0 && hideIfNoVotes) {
    return null;
  }

  return <div className={classNames("w-fit", absolute && "relative")}>
    {showKarmaMeta && <div className="flex items-center">
      <LWTooltip title="total karma" className="flex! h-6 min-w-9 items-center">
        <MetaInfo className="mr-4 flex! h-5">
          <StarIcon className={ICON_CLASSES}/>{ user.karma || 0 }
        </MetaInfo>
      </LWTooltip>
      {totalReceivedVotes > 0 && <LWTooltip title={recentKarmaTooltip(user)} className="flex! h-6 min-w-9 items-center">
        <MetaInfo className="mr-4 flex! h-5">
          <StarBorderIcon className={ICON_CLASSES}/>{user.recentKarmaInfo.last20karma}
        </MetaInfo>
      </LWTooltip>}
      <LWTooltip title={downvoterTooltip(user)} className="flex! h-6 min-w-9 items-center">
        <MetaInfo className="mr-4 flex! h-5 min-w-9 items-center">
          <ForumIcon icon="ExpandMore" className="tw-static top-1 mr-0 text-grey-700 [--icon-size:20px]"/> {user.recentKarmaInfo.downvoterCount ?? 0}
        </MetaInfo>
      </LWTooltip>
      <LWTooltip title={<div><div>Total Downvote Ratio {roundedDownvoteRatio}</div>
        <li>{user.smallUpvoteReceivedCount || 0} Small Upvotes</li>
        <li>{user.bigUpvoteReceivedCount || 0} Big Upvotes</li>
        <li>{user.smallDownvoteReceivedCount || 0} Small Downvotes</li>
        <li>{user.bigDownvoteReceivedCount || 0} Big Downvotes</li>
      </div>} className="flex! h-6 min-w-9 items-center">
        <MetaInfo className="mr-4 flex! h-5">
          <span className="mr-0.5 flex size-[15px] justify-center font-semibold">%</span> {roundedDownvoteRatio}
        </MetaInfo>
      </LWTooltip>
    </div>}
    <ul className={classNames("m-0 pl-4", absolute && "absolute top-5 -left-9 w-max list-none")}>
      {strictestRateLimits.map(({name, isActive, rateLimitType}) => {
        const isNewUserDefault = rateLimitType === 'newUserDefault';
        const tooltipTitle = isNewUserDefault ? 'New user default rate limit' : `Calculated via: ${isActive.toString()}`;
        return (
          <li key={`${user._id}rateLimitstrict${name}`}>
            <div className={classNames(isNewUserDefault && "opacity-50")}>
              <LWTooltip title={tooltipTitle}><MetaInfo>{name}</MetaInfo></LWTooltip>
            </div>
          </li>
        );
    })}
    </ul>
  </div>;
}

export default UserAutoRateLimitsDisplay
