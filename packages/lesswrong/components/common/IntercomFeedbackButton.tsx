import React, { useCallback } from "react";
import { useTracking } from "../../lib/analyticsEvents";
import { useCurrentUser } from "./withUser";
import classNames from "classnames";
import LWTooltip from "./LWTooltip";
import { useOpenSupportChat } from '@/components/hooks/useSupportChat';

const IntercomFeedbackButton = ({title = "Give feedback", eventName, className}: {
  title?: string,
  eventName: string,
  className?: string,
}) => {
  const currentUser = useCurrentUser();
  const {captureEvent} = useTracking();
  const openSupportChat = useOpenSupportChat();
  const onClick = useCallback(() => {
    openSupportChat(eventName);
    captureEvent(eventName);
  }, [eventName, captureEvent, openSupportChat]);
  return (
    <LWTooltip title={
      currentUser?.hideIntercom
        ? "You must enable Intercom in your user settings"
        : ""
    }>
      <a onClick={onClick} className={classNames(
        "font-sans text-[13px] font-semibold text-grey-600! hover:text-grey-800! hover:opacity-100",
        className,
      )}>
        {title}
      </a>
    </LWTooltip>
  );
}

export default IntercomFeedbackButton;


