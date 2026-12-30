import classNames from 'classnames';
import { useForumType } from '@/components/hooks/useForumType';
import React from "react";
import { isNewUser } from "../../lib/collections/users/helpers";
import { siteNameWithArticleSetting } from "../../lib/instanceSettings";
import { isFriendlyUI } from "../../themes/forumTheme";
import LWTooltip from "../common/LWTooltip";
import ForumIcon from "../common/ForumIcon";
import { safeForDarkMode } from '@/components/hooks/defineStyles';

const UserCommentMarkers = ({user, isPostAuthor, className}: {
  user?: UsersMinimumInfo|null,
  isPostAuthor?: boolean,
  className?: string,
}) => {
  const { forumType } = useForumType();

  if (!user) {
    return null;
  }

  const showAuthorIcon = isFriendlyUI() && isPostAuthor;
  const showNewUserIcon = isNewUser(user, forumType);

  if (!showAuthorIcon && !showNewUserIcon) {
    return null;
  }
  return (
    <span className={className}>
      {showAuthorIcon &&
        <LWTooltip
          placement="bottom-start"
          title="Post author"
          className="mx-[3px] my-0"
        >
          <ForumIcon icon="Author" className="align-text-bottom text-grey-500 [--icon-size:16px]" />
        </LWTooltip>
      }
      {showNewUserIcon &&
        <LWTooltip
          placement="bottom-start"
          title={`${user.displayName} is either new on ${siteNameWithArticleSetting.get(forumType)} or doesn't have much karma yet.`}
          className="mx-[3px] my-0"
        >
          <ForumIcon icon="Sprout" className={classNames(
            "relative -bottom-0.5 [--icon-size:16px]",
            safeForDarkMode("text-[#69886e]"),
          )} />
        </LWTooltip>
      }
    </span>
  );
}

export default UserCommentMarkers;


