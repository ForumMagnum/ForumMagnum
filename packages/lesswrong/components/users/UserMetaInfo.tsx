// TODO: Reconcile this file with user meta info the LW user profile page
import React from 'react';
import DescriptionIcon from '@/lib/vendor/@material-ui/icons/src/Description';
import MessageIcon from '@/lib/vendor/@material-ui/icons/src/Message';
import TagIcon from '@/lib/vendor/@material-ui/icons/src/LocalOffer';
import classNames from 'classnames';
import ForumIcon from "../common/ForumIcon";
import FormatDate from "../common/FormatDate";
import { TooltipSpan } from '../common/FMTooltip';

export const UserMetaInfo = ({user, hideAfKarma, hideWikiContribution, hidePostCount, hideCommentCount, omegaAlignment = "legacy", hideInfoOnSmallScreen, infoClassName, className}: {
  user: UsersMinimumInfo & { voteReceivedCount?: number | null },
  hideAfKarma?: boolean,
  hideWikiContribution?: boolean,
  hidePostCount?: boolean,
  hideCommentCount?: boolean,
  omegaAlignment?: "legacy" | "inline",
  hideInfoOnSmallScreen?: boolean,
  infoClassName?: string,
  className?: string,
}) => {
  const { createdAt, karma, afKarma, postCount, commentCount, tagRevisionCount: wikiContributionCount } = user;
  const voteReceivedCount = user.voteReceivedCount;

  const infoClasses = classNames(
    "UserMetaInfo-info mr-2 flex items-center type-comment text-[1.1rem] text-nowrap",
    infoClassName,
  );

  const karmaTooltip = voteReceivedCount != null
    ? `${karma} karma (${Math.round(voteReceivedCount)} votes)`
    : `${karma} karma`;

  return <div className={classNames("flex items-center", className)}>
      {(karma !== 0) && <TooltipSpan title={karmaTooltip}>
        <div className={infoClasses}>
          <ForumIcon icon="Star" className="relative [--icon-size:1rem]" />
          <div>{karma}</div>
        </div>
      </TooltipSpan>}
      {!hideAfKarma && afKarma > 0 && <TooltipSpan title={`${afKarma} alignment karma`}>
        <div className={infoClasses}>
          <div className={classNames(
            "relative size-[1rem] font-[family-name:Palatino,'Palatino_Linotype','Palatino_LT_STD','Book_Antiqua',Georgia,serif] font-semibold",
            omegaAlignment === "legacy" && "-mt-1",
          )}>Ω</div>
          <div>{afKarma}</div>
        </div>
      </TooltipSpan>}
      {!hidePostCount && (postCount > 0) && <TooltipSpan title={`${postCount} posts`}>
        <div className={classNames(infoClasses, hideInfoOnSmallScreen && "max-[501px]:hidden")}>
          <DescriptionIcon className="relative size-[1rem]" />
          {postCount}
        </div>
      </TooltipSpan>}
      {!hideCommentCount && (commentCount > 0) && <TooltipSpan title={`${commentCount} comments`}>
        <div className={classNames(infoClasses, hideInfoOnSmallScreen && "max-[501px]:hidden")}>
          <MessageIcon className="relative size-[1rem]" />
          {commentCount}
        </div>
      </TooltipSpan>}
      {!hideWikiContribution && !!wikiContributionCount && <TooltipSpan title={`${wikiContributionCount} wiki edits`}>
        <div className={infoClasses}>
          <TagIcon className="relative size-[1rem]"  />
          {wikiContributionCount}
        </div>
      </TooltipSpan>}
      <div className={infoClasses}>
        <FormatDate date={createdAt}/>
      </div>
    </div>
}

export default UserMetaInfo;
