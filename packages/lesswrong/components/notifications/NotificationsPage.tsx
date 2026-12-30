"use client";

import React, { useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { useNavigate, useSubscribedLocation } from '@/lib/routeUtil';
import { useCurrentUser } from '../common/withUser';
import ErrorAccessDenied from '../common/ErrorAccessDenied';
import SingleColumnSection from '../common/SingleColumnSection';
import { useUnreadNotifications } from '../hooks/useUnreadNotifications';
import NotificationsPageList from './NotificationsPageList';
import NotificationsPageKarmaChangesList from './NotificationsPageKarmaChangesList';
import { Card } from '../widgets/Paper';

type NotificationTab = 'all' | 'posts' | 'comments' | 'messages' | 'karma';

const notificationTabTerms: Record<Exclude<NotificationTab, 'karma'>, Omit<NotificationsViewTerms, 'userId'>> = {
  all: { view: 'userNotifications' },
  posts: { view: 'userNotifications', type: 'newPost' },
  comments: { view: 'userNotifications', type: 'newComment' },
  messages: { view: 'userNotifications', type: 'newMessage' },
};

const tabLabels: Record<NotificationTab, string> = {
  all: 'All',
  posts: 'Posts',
  comments: 'Comments',
  messages: 'Messages',
  karma: 'Karma',
};

const hashToTab = (hash: string): NotificationTab => {
  switch (hash) {
    case '#posts':
      return 'posts';
    case '#comments':
      return 'comments';
    case '#messages':
      return 'messages';
    case '#karma':
      return 'karma';
    default:
      return 'all';
  }
};

const TABS: readonly NotificationTab[] = ['all', 'posts', 'comments', 'messages', 'karma'];

const NotificationsPage = () => {
  const currentUser = useCurrentUser();
  const navigate = useNavigate();
  const hash = useSubscribedLocation(({ location }) => location.hash);
  const { notificationsOpened } = useUnreadNotifications();
  const [activeTab, setActiveTab] = useState<NotificationTab>(() => hashToTab(hash));
  const markedReadForUserRef = useRef<string | null>(null);

  useEffect(() => {
    setActiveTab(hashToTab(hash));
  }, [hash]);

  useEffect(() => {
    if (!currentUser?._id || markedReadForUserRef.current === currentUser._id) {
      return;
    }

    markedReadForUserRef.current = currentUser._id;
    void notificationsOpened();
  }, [currentUser?._id, notificationsOpened]);

  if (!currentUser) {
    return <ErrorAccessDenied />;
  }

  const handleChangeTab = (value: NotificationTab) => {
    setActiveTab(value);
    navigate({ hash: value === 'all' ? '' : `#${value}` }, { replace: true, scroll: false });
  };

  return (
    <SingleColumnSection className="mb-20">
      <div className="pt-10 pb-6 max-sm:pt-5 max-sm:pb-4">
        <h1 className="m-0 font-header text-[28px] leading-[1.2] font-semibold -tracking-[0.01em] text-normal max-sm:text-[24px]">
          Notifications
        </h1>
      </div>

      <Card className="overflow-hidden rounded-none border border-grey-alpha/20 bg-panel-default shadow-none">
        <div className="flex gap-0 border-b border-grey-alpha/20 px-2 py-0 max-sm:px-1" role="tablist" aria-label="Notification categories">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              className={classNames(
                "min-w-0 cursor-pointer appearance-none border-t-0 border-r-0 border-b-2 border-l-0 bg-transparent px-4 py-3 type-body2 text-[14px] leading-[1.2] font-medium transition-[color,border-color] duration-120 hover:text-normal focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-grey-alpha/35 max-sm:px-3 max-sm:py-2.5 max-sm:text-[13px]",
                activeTab === tab ? "border-b-grey-alpha/87 text-normal" : "border-transparent text-dim55",
              )}
              onClick={() => handleChangeTab(tab)}
            >
              {tabLabels[tab]}
            </button>
          ))}
        </div>

        <div className="min-h-[120px]">
          {activeTab === 'karma' ? (
            <NotificationsPageKarmaChangesList />
          ) : (
            <NotificationsPageList
              terms={{
                ...notificationTabTerms[activeTab],
                userId: currentUser._id,
              }}
            />
          )}
        </div>
      </Card>
    </SingleColumnSection>
  );
};

export default NotificationsPage;
