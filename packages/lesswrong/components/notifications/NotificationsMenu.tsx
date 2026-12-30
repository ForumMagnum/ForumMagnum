import React, { useCallback, useState } from 'react';
import { useUnreadNotifications } from '../hooks/useUnreadNotifications';
import { Badge } from "@/components/widgets/Badge";
import Tab from '@/lib/vendor/@material-ui/core/src/Tab';
import Tabs from '@/lib/vendor/@material-ui/core/src/Tabs';
import ClearIcon from '@/lib/vendor/@material-ui/icons/src/Clear';
import PostsIcon from '@/lib/vendor/@material-ui/icons/src/Description';
import CommentsIcon from '@/lib/vendor/@material-ui/icons/src/ModeComment';
import MailIcon from '@/lib/vendor/@material-ui/icons/src/Mail';
import { useCurrentUserId } from '../common/withUser';
import { Drawer } from '@/components/material-ui/Drawer'
import ForumIcon from "../common/ForumIcon";
import ErrorBoundary from "../common/ErrorBoundary";
import LWTooltip from "../common/LWTooltip";
import NotificationsList from "./NotificationsList";
import { useReadQuery } from '@/lib/crud/useQuery';
import { SuspenseWrapper } from '../common/SuspenseWrapper';
import { registerComponent } from '@/lib/vulcan-lib/components';
import { Link } from '@/lib/reactRouterWrapper';

const ICON_CLASSES = "text-grey-alpha/80 group-hover/notifications-tab:text-grey-alpha";

const NotificationsMenuInner = ({open, setIsOpen, hasOpened}: {
  open: boolean,
  setIsOpen: (isOpen: boolean) => void,
  hasOpened: boolean,
}) => {
  const currentUserId = useCurrentUserId();
  const [tab,setTab] = useState(0);
  const onClose = useCallback(() => setIsOpen(false), [setIsOpen]);

  if (!currentUserId) {
    return null;
  }
  const notificationCategoryTabs: Array<{ name: string, icon: () => React.ReactNode, terms: NotificationsViewTerms }> = [
    {
      name: "All Notifications",
      icon: () => (<ForumIcon icon="Bell" className={ICON_CLASSES}/>),
      terms: {view: "userNotifications"},
    },
    {
      name: "New Posts",
      icon: () => (<PostsIcon className={ICON_CLASSES}/>),
      terms: {view: 'userNotifications', type: "newPost"},
    },
    {
      name: "New Comments",
      icon: () => (<CommentsIcon className={ICON_CLASSES}/>),
      terms: {view: 'userNotifications', type: "newComment"},
    },
    {
      name: "New Messages",
      icon: () => (
        <Badge
          className="[vertical-align:inherit]!"
          badgeClassName="pointer-events-none top-0 -right-[15px] bg-inherit text-[12px] font-medium text-dim60!"
          badgeContent={<SuspenseWrapper name="UnreadPrivateMessagesCountBadge">
            <ErrorBoundary hideMessage>
              <UnreadPrivateMessagesCountBadge/>
            </ErrorBoundary>
          </SuspenseWrapper>}
        >
          <MailIcon className={ICON_CLASSES} />
        </Badge>
      ),
      terms: {view: 'userNotifications', type: "newMessage"},
    }
  ];
  const category = notificationCategoryTabs[tab];
  const notificationTerms = category.terms;

  return (
    <div className="inline-block align-top">
      <ErrorBoundary>
        {open && <Drawer
          open={open}
          anchor="right"
          onClose={onClose}
          paperClassName="z-notifications-menu w-[270px] shadow-[0_3px_10px_--alpha(var(--lw-color-grey-alpha)/16%),0_3px_10px_--alpha(var(--lw-color-grey-alpha)/23%)]!"
          variant="persistent"
        >
          { hasOpened && <div className="notifications-menu-content">
            <Tabs
              fullWidth={true}
              value={tab}
              className="bg-grey-100"
              onChange={(event, tabIndex) => {
                if (tabIndex >= notificationCategoryTabs.length) {
                  setIsOpen(false);
                } else {
                  setTab(tabIndex);
                }
              }}
            >
              {notificationCategoryTabs.map(notificationCategory =>
                <Tab
                  icon={
                    <LWTooltip title={notificationCategory.name} placement="bottom">
                      {notificationCategory.icon()}
                    </LWTooltip>
                  }
                  key={notificationCategory.name}
                  className="group/notifications-tab min-w-auto text-slightly-dim"
                />
              )}
              
              {/* Include an extra, hidden tab to reserve space for the settings
                * and close/X buttons (which hover over the tabs). Selecting this "tab"
                * (with a keyboard shortcut) closes the drawer (with a special
                * case in onChange).
                */}
              <Tab className="pointer-events-none w-[68px] min-w-auto" />
            </Tabs>
            <div className="absolute top-0 right-0 flex">
              <LWTooltip title="Notification settings" placement="bottom">
                <Link to="/account?tab=settings-notifications" onClick={onClose} className="block h-12 px-1.5 py-3 text-grey-alpha/30 hover:text-normal">
                  <ForumIcon icon="Settings" className="[--icon-size:20px]"/>
                </Link>
              </LWTooltip>
              <div
                // Covers the header's bell icon, so that clicking the bell a second time
                // closes the drawer rather than hitting something else
                className="group/cancel h-12 cursor-pointer pr-[5px] pl-2"
                onClick={() => setIsOpen(false)}
              >
                <ClearIcon className="m-2.5 text-grey-alpha/30 group-hover/cancel:text-normal" />
              </div>
            </div>
            <NotificationsList terms={{...notificationTerms, userId: currentUserId}} closeMenu={onClose}/>
          </div>}
        </Drawer>}
      </ErrorBoundary>
    </div>
  )
};

const UnreadPrivateMessagesCountBadge = () => {
  const {unreadNotificationCountsQueryRef} = useUnreadNotifications();
  const {data} = useReadQuery(unreadNotificationCountsQueryRef!);
  const unreadPrivateMessages = data?.unreadNotificationCounts?.unreadPrivateMessages ?? 0;
  return unreadPrivateMessages>0 ? `${unreadPrivateMessages}` : ""
}

const NotificationsMenu = ({open, setIsOpen, hasOpened}: {
  open: boolean,
  setIsOpen: (isOpen: boolean) => void,
  hasOpened: boolean,
}) => {
  return <SuspenseWrapper name="NotificationsMenu">
    <ErrorBoundary>
      <NotificationsMenuInner open={open} setIsOpen={setIsOpen} hasOpened={hasOpened}/>
    </ErrorBoundary>
  </SuspenseWrapper>
}

export default registerComponent("NotificationsMenu", NotificationsMenu, {
  areEqual: "auto"
});


