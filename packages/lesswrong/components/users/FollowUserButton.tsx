import { useForumType } from '@/components/hooks/useForumType';
import { useTracking } from '@/lib/analyticsEvents';
import React from 'react';
import { useCurrentUser } from '../common/withUser';
import { useNotifyMe } from '../hooks/useNotifyMe';
import { useOptimisticToggle } from '../hooks/useOptimisticToggle';
import classNames from 'classnames';
import { userGetDisplayName } from '@/lib/collections/users/helpers';
import { useMutationNoCache } from '@/lib/crud/useMutationNoCache';
import { gql } from '@/lib/generated/gql-codegen';
import LWTooltip from "../common/LWTooltip";
import { useDialog } from '../common/withDialog';
import LoginPopup from "../users/LoginPopup";

export const FollowUserButton = ({user, styleVariant = "default"}: {
  user: UsersMinimumInfo,
  styleVariant?: "default" | "ultraFeed",
}) => {
  const { forumType } = useForumType();
  const { captureEvent } = useTracking();
  const currentUser = useCurrentUser();
  const { openDialog } = useDialog();

  const { isSubscribed, onSubscribe, disabled } = useNotifyMe({
    document: user,
    overrideSubscriptionType: "newActivityForFeed",
    hideFlashes: true,
  });

  const onSubscribeWithDM = async (ev: React.MouseEvent<Element, MouseEvent>) => {
    const onSubscribeNullSafe = onSubscribe ?? (() => Promise.resolve())

    await onSubscribeNullSafe(ev);
    return await sendNewFollowDM({ variables: { eventType: "newFollowSubscription" } });
  }

  const [subscribed, toggleSubscribed] = useOptimisticToggle(
    isSubscribed ?? false,
    onSubscribeWithDM
  );

  const [sendNewFollowDM] = useMutationNoCache(gql(`
    mutation sendEventTriggeredDM($eventType: String!) {
      sendEventTriggeredDM(eventType: $eventType)
    }
  `));

  const handleSubscribe = (ev: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    if (!currentUser) {
        openDialog({
          name: "LoginPopup",
          contents: ({ onClose }) => <LoginPopup onClose={onClose} />,
        });
      return;
    }
    void toggleSubscribed(ev);
    captureEvent("followUserButtonClick", {subcribedToUser: user._id, subscribed: !subscribed})
  }

  const followTooltip = `${userGetDisplayName(user, forumType)}'s content will appear in your feed`

  if (disabled) {
    return null;
  }

  const rootStyle = classNames(
    "cursor-pointer type-comment",
    styleVariant === "ultraFeed" ? "flex h-8 w-[90px] items-center justify-center rounded-[4px] border-none bg-primary-main px-2 py-0 text-[16px] font-medium text-always-white transition-all duration-200 hover:opacity-90" : "text-primary-main",
  );
  const subscribedStyle = styleVariant === "ultraFeed" ? "bg-grey-200! text-grey-500 hover:bg-grey-300! hover:text-grey-900" : "[color:unset]!";

  return <div 
    className={classNames(rootStyle, {[subscribedStyle]: subscribed})} 
    onClick={handleSubscribe}
  >
    <LWTooltip title={followTooltip} placement="top" disabled={subscribed}>
      {subscribed ? "Following" : "Follow"}
    </LWTooltip>
  </div>;
}

export default FollowUserButton;


