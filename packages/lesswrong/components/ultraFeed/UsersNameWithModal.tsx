import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import classNames from 'classnames';
import UsersName from '../users/UsersName';
import UltraFeedUserCard from '../ultraFeed/UltraFeedUserCard';
import HoverOver from '../common/HoverOver';
import { userGetDisplayName, userGetProfileUrl } from '../../lib/collections/users/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import { AnalyticsContext } from '../../lib/analyticsEvents';
import type { TooltipPlacement } from "@/components/common/TooltipGroup";
import UserNameDeleted from '../users/UserNameDeleted';
import SubscriptionsIcon from '@/lib/vendor/@material-ui/icons/src/NotificationsNone';
import { useHover } from '../common/withHover';
import { useNoKibitz } from '../hooks/useNoKibitz';

const SUBSCRIBE_ICON_CLASSES = "relative top-[3px] ml-[3px] size-[15px] text-grey-600";

/**
 * A username component introduced for the UltraFeed, originally so that a modal was opened upon click.
 * Currently, the difference is in tooltip/hover shown.
 * TODO: Reconcile with existing UsersName component.
 */
const UsersNameWithModal = ({
  user,
  documentId,
  nofollow = false,
  tooltipPlacement = "bottom-start",
  className,
  simple = false,
  showSubscribedIcon = false,
  ...otherProps
}: {
  user?: UsersMinimumInfo | null | undefined;
  documentId?: string;
  nofollow?: boolean;
  tooltipPlacement?: TooltipPlacement;
  className?: string;
  simple?: boolean;
  showSubscribedIcon?: boolean;
  color?: boolean;
  pageSectionContext?: string;
}) => {
  const { forumType } = useForumType();
  const {eventHandlers, hover} = useHover({
    eventProps: {
      pageSubElementContext: "ultraFeedUserName",
      userId: user?._id
    },
  });
  const noKibitz = useNoKibitz(user);
  const nameHidden = noKibitz && !hover;

  if (!user && !documentId) {
    return <UsersName user={user} documentId={documentId} {...otherProps} className={className} />;
  }

  if (!user && documentId) {
    return <UsersName documentId={documentId} {...otherProps} className={className} />;
  }

  if (!user || user.deleted) {
    return <UserNameDeleted />;
  }

  const displayName = nameHidden ? "(hidden)" : userGetDisplayName(user, forumType);
  const profileUrl = userGetProfileUrl(user);

  if (simple) {
    return (
      <span {...eventHandlers} className={classNames(className, noKibitz && "min-w-[55px]")} >
        {displayName}
        {showSubscribedIcon && <SubscriptionsIcon className={SUBSCRIBE_ICON_CLASSES} />}
      </span>
    );
  }

  return (
    <AnalyticsContext pageElementContext="ultraFeedUserName" userIdDisplayed={user._id}>
      <span {...eventHandlers}>
        <HoverOver
          title={<UltraFeedUserCard user={user} />}
          placement={tooltipPlacement}
          clickable
          disabledOnMobile
          flip
          popperClassName="max-w-none bg-transparent p-0!"
        >
          <Link
            to={profileUrl}
            className={classNames(className, noKibitz && "min-w-[55px]")}
            {...(nofollow ? { rel: "nofollow" } : {})}
          >
            {displayName}
            {showSubscribedIcon && <SubscriptionsIcon className={SUBSCRIBE_ICON_CLASSES} />}
          </Link>
        </HoverOver>
      </span>
    </AnalyticsContext>
  );
};

export default UsersNameWithModal;

