import { useForumType } from '@/components/hooks/useForumType';
import React from "react";
import { fmCrosspostSiteNameSetting, fmCrosspostBaseUrlSetting } from "../../../lib/instanceSettings";
import { compassIcon } from "../../icons/compassIcon";
import { lightbulbIcon } from "../../icons/lightbulbIcon";
import { combineUrls } from "../../../lib/vulcan-lib/utils";
import LWTooltip from "../../common/LWTooltip";

const CrosspostHeaderIcon = ({post}: {
  post: PostsWithNavigation|PostsWithNavigationAndRevision|PostsList|PostsEdit,
}) => {
  const { isLW, forumType } = useForumType();

  if (!post.fmCrosspost) {
    return null;
  }
  const icon = isLW ? lightbulbIcon : compassIcon;
  const tip = post.fmCrosspost.hostedHere
    ? `This post was crossposted to ${fmCrosspostSiteNameSetting.get(forumType)}. Click to view.`
    : `This is a crosspost. Click to view the original on ${fmCrosspostSiteNameSetting.get(forumType)}.`;
  const href = combineUrls(fmCrosspostBaseUrlSetting.get(forumType) ?? "", `posts/${post.fmCrosspost.foreignPostId}`);

  return (
    <div className="inline-block">
      <a href={href} target="_blank" rel="noreferrer">
        <LWTooltip title={tip}>
          <span className="-ml-1.5 inline-block w-5 align-sub text-grey-600">{icon}</span>
        </LWTooltip>
      </a>
    </div>
  );
}

export default CrosspostHeaderIcon;


