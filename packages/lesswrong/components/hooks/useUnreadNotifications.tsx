import type { ForumTypeString } from '@/lib/instanceSettings';
import React, { FC, ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { gql } from '@/lib/generated/gql-codegen';
import { useOnNavigate } from '../hooks/useOnNavigate';
import { useCurrentUserId } from '../common/withUser';
import { useUpdateCurrentUser } from './useUpdateCurrentUser';
import { type QueryRef, useApolloClient } from '@apollo/client/react';
import { NotificationsListMultiQuery } from '../notifications/NotificationsListMultiQuery';
import { SuspenseWrapper } from '../common/SuspenseWrapper';
import type { ResultOf } from '@graphql-typed-document-node/core';
import ErrorBoundary from '../common/ErrorBoundary';
import { useIdlenessDetection } from './useIdlenessDetection';
import { usePageVisibility } from './usePageVisibility';
import { faviconUrlSetting, faviconWithBadgeSetting } from '../../lib/instanceSettings';
import { useIsMounted } from './useIsMounted';
import { useBackgroundQuery, useReadQuery } from '@/lib/crud/useQuery';
import { getBrowserLocalStorage, safeStorageSetItem } from '../editor/localStorageHandlers';
import { usePrerenderablePathname } from '../next/usePrerenderablePathname';
import { isDirectMessagesRoute } from '@/lib/routeChecks';
import { lowPriorityContext } from '@/lib/apollo/batchContexts';

export type NotificationCountsResult = {
  checkedAt: Date,
  unreadNotifications: number
  unreadPrivateMessages: number
  faviconBadgeNumber: number
};

const notificationsCheckedAtLocalStorageKey = "notificationsCheckedAt";

const POLLING_INTERVAL_MS = 60 * 1000;
const DIRECT_MESSAGES_POLLING_INTERVAL_MS = 5 * 1000;

export const UnreadNotificationCountsQuery = gql(`
    query UnreadNotificationCountQuery {
      unreadNotificationCounts {
        unreadNotifications
        unreadPrivateMessages
        faviconBadgeNumber
        checkedAt
      }
    }
  `)

type UnreadNotificationsContext = {
  unreadNotificationCountsQueryRef: QueryRef<ResultOf<typeof UnreadNotificationCountsQuery>> | undefined,
  notificationsOpened: () => Promise<void>,
  refetchUnreadNotifications: () => Promise<void>,
  latestUnreadCount: number | null,
}

const unreadNotificationsContext = createContext<UnreadNotificationsContext>({
  unreadNotificationCountsQueryRef: undefined,
  notificationsOpened: async () => {},
  refetchUnreadNotifications: async () => {},
  latestUnreadCount: null,
});

/**
 * Get the number of unread notifications (the number displayed on the badge by
 * the bell icon). Refreshes on navigation and on restoring a background tab.
 *
 * This uses the dedicated unreadNotificationCounts resolver, to deal with a
 * particular subtlety: when refreshing after a navigation or tab focus, the
 * value we have on the client for currentUser.lastNotificationsCheck is not
 * necessarily up to date. In particular if you open a tab, leave it in the
 * background for awhile while checking notifications in other tabs, then
 * come back to the background tab, using the client-cached value for
 * lastNotificationsCheck would cause a spurious unread-notification count.
 */
export const UnreadNotificationsContextProvider: FC<{
  children: ReactNode,
}> = ({children}) => {
  const currentUserId = useCurrentUserId();
  const updateCurrentUser = useUpdateCurrentUser();
  const apolloClient = useApolloClient();

  const [latestUnreadCount, setLatestUnreadCount] = useState<number | null>(null);
  
  //function updateFavicon(unreadNotificationCounts: NotificationCountsResult) {
    /*
     * TODO: this is disabled right now because it's not a great experience showing up on all tabs for all notifications.
     * Will re-enable it when we figure out a better ontology, i.e. showing it only on dialogue pages for new dialogue content,
     * or only showing it on the page where a user is actively in a conversation and got a new DM.
     */
    // const faviconBadgeNumber = result.unreadNotificationCounts?.faviconBadgeNumber;
    // setFaviconBadge(faviconBadgeNumber);
  //}
  
  const [unreadNotificationCountsQueryRef, {refetch: refetchCounts}] = useBackgroundQuery(UnreadNotificationCountsQuery, {
    skip: !currentUserId,
    context: lowPriorityContext,
    //onCompleted: (data) => updateFavicon(withDateFields(data.unreadNotificationCounts, ['checkedAt'])),
  });

  // Prefetch notifications. This matches the view that the notifications sidebar
  // opens to by default (in `NotificationsMenu`); it isn't actually *used* here
  // but having fetched it puts it into the cache, which saves a load-spinner
  // in the crucial "click the notifications icon after site load" interaction.
  const [_queryRef, {refetch: refetchNotifications}] = useBackgroundQuery(NotificationsListMultiQuery, {
    variables: {
      selector: { userNotifications: { userId: currentUserId } },
      limit: 20,
      enableTotal: false,
    },
    skip: !currentUserId,
    context: lowPriorityContext,
  });
  
  const refetchBoth = useCallback(async () => {
    if (currentUserId) {
      void refetchNotifications();

      const newCounts = await refetchCounts();
      //updateFavicon(withDateFields(newCounts.data.unreadNotificationCounts, ['checkedAt']));
    }
  }, [currentUserId, refetchCounts, refetchNotifications]);

  useOnNavigate(refetchBoth);
  // useOnFocusTab(refetchBoth);
  
  const notificationsOpened = useCallback(async () => {
    const now = new Date();
    await updateCurrentUser({
      lastNotificationsCheck: now,
    });

    // This will cause NotificationEffects to update latestUnreadCount for us,
    // which we want to happen before `refetchBoth` comes back to us with the real data
    apolloClient.cache.writeQuery({
      query: UnreadNotificationCountsQuery,
      data: {
        unreadNotificationCounts: {
          __typename: "NotificationCounts",
          unreadNotifications: 0,
          checkedAt: now.toISOString(),
          unreadPrivateMessages: 0,
          faviconBadgeNumber: 0,
        },
      },
    });

    void refetchBoth();

    safeStorageSetItem(getBrowserLocalStorage(), notificationsCheckedAtLocalStorageKey, now.toISOString());
  }, [updateCurrentUser, apolloClient.cache, refetchBoth]);

  const providedContext: UnreadNotificationsContext = useMemo(() => ({
    unreadNotificationCountsQueryRef,
    notificationsOpened,
    refetchUnreadNotifications: refetchBoth,
    latestUnreadCount,
  }), [ unreadNotificationCountsQueryRef, notificationsOpened, refetchBoth, latestUnreadCount ]);

  return (
    <unreadNotificationsContext.Provider value={providedContext}>
      {unreadNotificationCountsQueryRef && <ErrorBoundary hideMessage>
        <SuspenseWrapper name="useUnreadNotifications">
          <NotificationsEffects queryRef={unreadNotificationCountsQueryRef} refetchCounts={refetchCounts} refetchBoth={refetchBoth} latestUnreadCount={latestUnreadCount} onCountChanged={setLatestUnreadCount} />
        </SuspenseWrapper>
      </ErrorBoundary>}
      {children}
    </unreadNotificationsContext.Provider>
  );
}

export const useUnreadNotifications = () => useContext(unreadNotificationsContext);

const NotificationsEffects = ({queryRef, refetchCounts, refetchBoth, latestUnreadCount, onCountChanged}: {
  queryRef: QueryRef<ResultOf<typeof UnreadNotificationCountsQuery>>,
  refetchCounts: () => void
  refetchBoth: () => void
  latestUnreadCount: number | null
  onCountChanged: (count: number) => void
}) => {
  const currentUserId = useCurrentUserId();
  const updateCurrentUser = useUpdateCurrentUser();
  const unreadNotificationCounts = useReadQuery(queryRef!);
  const checkedAt = unreadNotificationCounts.data.unreadNotificationCounts.checkedAt;
  const { getIsMounted } = useIsMounted();
  const isDirectMessagesPage = isDirectMessagesRoute(usePrerenderablePathname());

  const lastCheckedRef = useRef(0);
  useEffect(() => {
    lastCheckedRef.current = Date.now();
  }, [checkedAt]);

  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Update the latest unread count when the query is rerun or the cache
  // is manually updated (i.e. by user clicking on the bell), if it's changed
  useEffect(() => {
    if (latestUnreadCount !== unreadNotificationCounts.data.unreadNotificationCounts.unreadNotifications) {
      onCountChanged(unreadNotificationCounts.data.unreadNotificationCounts.unreadNotifications);
    }
  }, [latestUnreadCount, unreadNotificationCounts.data.unreadNotificationCounts.unreadNotifications, onCountChanged]);

  // Subscribe to localStorage change events. The localStorage key
  // "notificationsCheckedAt" contains a date; when the user checks
  // notifications they write that key. If there's a badge notification,
  // other tabs handle the event by clearing the badge.
  useEffect(() => {
    const storageEventListener = (event: StorageEvent) => {
      if (
        event.key === notificationsCheckedAtLocalStorageKey
        && event.newValue
      ) {
        const newCheckedAt = new Date(event.newValue);
        if (checkedAt && newCheckedAt.getTime() > new Date(checkedAt).getTime()) {
          void refetchCounts();
        }
      }
    };
    window.addEventListener("storage", storageEventListener);

    return () => {
      window.removeEventListener("storage", storageEventListener);
    };
  }, [refetchCounts, checkedAt, updateCurrentUser]);

  const pollForNotifications = useCallback(async () => {
    if (!currentUserId) {
      return;
    }
    if (!getIsMounted()) {
      return;
    }
    if (userIsIdleRef.current || !pageIsVisibleRef.current) {
      return;
    }
    if (!isDirectMessagesPage && Date.now() - lastCheckedRef.current < POLLING_INTERVAL_MS) {
      return;
    }
    lastCheckedRef.current = Date.now();
    const response = await fetch("/api/latestNotification");
    const { latestNotificationAt } = await response.json();
    if (latestNotificationAt && new Date(latestNotificationAt) > new Date(checkedAt)) {
      void refetchBoth();
    }
  }, [currentUserId, refetchBoth, getIsMounted, isDirectMessagesPage, checkedAt]);
  
  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, []);
  const startPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }

    // This runs at the faster rate on every page, with pollForNotifications
    // skipping the calls that come too soon. Becoming idle or hidden restarts the
    // interval, so one lasting POLLING_INTERVAL_MS might never finish.
    pollingIntervalRef.current = setInterval(pollForNotifications, DIRECT_MESSAGES_POLLING_INTERVAL_MS);
  }, [pollForNotifications]);
  
  const userIsIdleRef = useRef(false);
  useIdlenessDetection(30, useCallback((isIdle) => {
    userIsIdleRef.current = isIdle;
    if (isIdle) {
      stopPolling();
    } else {
      startPolling();
    }
  }, [stopPolling, startPolling]));
  const pageIsVisibleRef = useRef(true);
  usePageVisibility((isVisible) => {
    pageIsVisibleRef.current = isVisible;
    if (isVisible) {
      startPolling();
    } else {
      stopPolling();
    }
  });

  useEffect(() => {
    if (!currentUserId) return;
    startPolling();
    
    return () => {
      stopPolling();
    };
  }, [currentUserId, startPolling, stopPolling]);

  return null;
}

/**
 * Set whether or not this tab's favicon has a badge (indicating unread
 * messages) on it. This takes a notification count, but only pays attention to
 * whether it's >0 or not (because the tab-bar icon is too small to display a
 * number in practice).
 *
 * This works by finding the <link rel="icon" href="..."> in the page's <head>
 * block and editing it directly. That <link rel> isn't owned by React (it's
 * part of the page-template that gets set up by SSR). We do it in this non-
 * Reacty way because React doesn't rerender components while the tab is in the
 * background.
 */
function setFaviconBadge(notificationCount: number, forumType: ForumTypeString) {
  const faviconLinkRel = document.querySelector("link[rel$=icon]");
  if (faviconLinkRel) {
    if (notificationCount > 0) {
      faviconLinkRel.setAttribute("href", faviconWithBadgeSetting.get(forumType) ?? faviconUrlSetting.get(forumType));
    } else {
      faviconLinkRel.setAttribute("href", faviconUrlSetting.get(forumType));
    }
  }
}

