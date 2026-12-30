import React from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { useUnreadNotifications } from '../hooks/useUnreadNotifications';
import IconButton from '@/lib/vendor/@material-ui/core/src/IconButton';
import { Badge } from "@/components/widgets/Badge";
import classNames from 'classnames';
import { gql } from "@/lib/generated/gql-codegen";
import ForumIcon from "../common/ForumIcon";
import { SuspenseWrapper } from '../common/SuspenseWrapper';
import { NOTIFICATIONS_MENU_BUTTON_CLOSED_CLASSES } from './notificationsMenuButtonStyles';
import { HEADER_BUTTON_CLASSES } from '../layout/headerButtonStyles';
import ErrorBoundary from '../common/ErrorBoundary';

import dynamic from 'next/dynamic';
const LWPopper = dynamic(() => import("../common/LWPopper"), { ssr: false });

const UserKarmaChangesQuery = gql(`
  query NotificationsMenuButton($documentId: String) {
    user(input: { selector: { documentId: $documentId } }) {
      result {
        ...UserKarmaChanges
      }
    }
  }
`);

type NotificationsMenuButtonProps = {
  open: boolean,
  toggle: () => void,
  className?: string,
}

const BookNotificationsMenuButtonInner = ({
  open,
  toggle,
  className,
}: NotificationsMenuButtonProps) => {
  const {latestUnreadCount} = useUnreadNotifications();
  const unreadNotifications = latestUnreadCount ?? 0;
  const buttonClass = classNames(
    "h-9 rounded-[4px] px-3 py-1.5",
    !open && NOTIFICATIONS_MENU_BUTTON_CLOSED_CLASSES,
    !open && "hover:bg-grey-alpha/8 [@media_(hover:none)]:hover:bg-transparent",
    open && "bg-grey-alpha/40 text-grey-0 hover:bg-grey-alpha/40",
  );
  return (
    <Badge
      className={classNames("[vertical-align:inherit]! font-[family-name:freight-sans-pro,sans-serif]", className)}
      badgeClassName="NotificationsMenuButton-badge pointer-events-none top-px right-px bg-inherit font-[family-name:freight-sans-pro,sans-serif]! text-[12px] font-medium [&&]:text-header"
      badgeContent={(unreadNotifications>0) ? `${unreadNotifications}` : ""}
    >
      <IconButton
        classes={{ root: buttonClass }}
        onClick={toggle}
      >
        {(unreadNotifications>0) ? <ForumIcon icon="Bell" /> : <ForumIcon icon="BellBorder" />}
      </IconButton>
    </Badge>
  );
}

const BookNotificationsMenuButtonPlaceholder = ({toggle}: {
  toggle: () => void,
}) => {
  const buttonClass = classNames(
    HEADER_BUTTON_CLASSES,
    NOTIFICATIONS_MENU_BUTTON_CLOSED_CLASSES,
    "px-3 py-1.5",
  );
  return <IconButton classes={{ root: buttonClass }} onClick={toggle}>
    <ForumIcon icon="BellBorder"/>
  </IconButton>
}

const hasKarmaChange = (
  currentUser: UsersCurrent | null,
  karmaChanges?: UserKarmaChanges | null,
) => {
  if (!currentUser || !karmaChanges?.karmaChanges) {
    return false;
  }
  const {
    updateFrequency, endDate, posts, comments, tagRevisions,
  } = karmaChanges.karmaChanges;
  if (
    !(posts?.length || comments?.length || tagRevisions?.length) ||
    updateFrequency === "disabled"
  ) {
    return false;
  }
  const lastOpened = currentUser.karmaChangeLastOpened ?? new Date(0);
  return lastOpened < (endDate ?? new Date(0)) || updateFrequency === "realtime";
}

const NotificationsMenuButton = ({ open, toggle, className }: NotificationsMenuButtonProps) => {
  const fallback = <BookNotificationsMenuButtonPlaceholder toggle={toggle} />
  return <SuspenseWrapper
    name="NotificationsMenuButton"
    fallback={fallback}
  >
    <ErrorBoundary fallback={fallback}>
      <BookNotificationsMenuButtonInner open={open} toggle={toggle} className={className}/>
    </ErrorBoundary>
  </SuspenseWrapper>
}

export default registerComponent("NotificationsMenuButton", NotificationsMenuButton, {
  areEqual: "auto",
});


