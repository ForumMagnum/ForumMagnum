'use client';

import classNames from 'classnames';
import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useApolloClient } from '@apollo/client/react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useCurrentUser } from '@/components/common/withUser';
import { useMessages } from '@/components/common/withMessages';
import { userIsAdminOrMod } from '@/lib/vulcan-users/permissions';
import { useSubscribedLocation, useNavigate } from '@/lib/routeUtil';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import type { ModerationInboxQueueQueryQuery, ModerationInboxCurationQueryQuery, ModerationInboxTeamInboxQueryQuery, ModerationInboxReportsAndTagsQueryQuery } from '@/lib/generated/gql-codegen/graphql';
import ErrorMessage from '@/components/common/ErrorMessage';
import { isMissingDocumentError } from '@/lib/utils/errorUtil';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import ArrowBackIcon from '@/lib/vendor/@material-ui/icons/src/ArrowBack';
import ModerationInboxList from './ModerationInboxList';
import ModerationUserDetailView from './ModerationUserDetailView';
import { useModeratedUserContents } from '@/components/hooks/useModeratedUserContents';
import ModerationUserKeyboardHandler from './ModerationUserKeyboardHandler';
import ModerationPostKeyboardHandler from './ModerationPostKeyboardHandler';
import Loading from '@/components/vulcan-core/Loading';
import groupBy from 'lodash/groupBy';
import sumBy from 'lodash/sumBy';
import { getUserReviewGroup, type TabId } from './groupings';
import { createInitialInboxState, getOrderedGroups, getVisibleTabsInOrder, inboxStateReducer, isUserTab } from './inboxReducer';
import { getModerationQueueSnapshot, type ModerationQueueSnapshot } from './moderationQueue';
import ModerationTabs, { type TabInfo } from './ModerationTabs';
import { UNDO_QUEUE_DURATION } from './constants';
import { useHydrateModerationPostCache } from '@/components/hooks/useHydrateModerationPostCache';
import { useCoreTags } from '@/components/tagging/useCoreTags';
import { CoreTagsKeyboardProvider } from '@/components/tagging/CoreTagsKeyboardContext';
import ModerationPostSidebar from './ModerationPostSidebar';
import CurationPostView from './CurationView';
import CurationKeyboardHandler from './CurationKeyboardHandler';
import ModerationUndoHistory from './ModerationUndoHistory';
import TeamInboxThreadView from './TeamInboxThreadView';
import TeamInboxContentPane from './TeamInboxContentPane';
import ModerationReportView from './ModerationReportView';
import ModerationReportKeyboardHandler from './ModerationReportKeyboardHandler';
import ModerationTagView from './ModerationTagView';
import ModerationTagKeyboardHandler from './ModerationTagKeyboardHandler';
import { getTeamInboxThreads, type TeamInboxThread } from './teamInboxThreads';
import { hideScrollBars } from '@/themes/styleUtils';
import { ConcurrentModeratorChangesContext, useConcurrentModeratorChanges } from './useConcurrentModeratorChanges';
import { breakpoints } from '@/lib/breakpoints';
import ModerationPanelDivider, { getPanelWidthStyle, usePersistedPanelWidth } from './ModerationPanelDivider';

const ModerationInboxQueueQuery = gql(`
  query ModerationInboxQueueQuery($userLimit: Int!, $reviewQueueLimit: Int!, $postLimit: Int!) {
    # Must stay first, so the time is taken before the queue below is read
    supermodQueueSnapshotTime
    users: supermodQueueUsers(limit: $userLimit) {
      results {
        ...SunshineUsersList
      }
    }
    reviewQueueUsers: supermodQueueUsers(limit: $reviewQueueLimit) {
      results {
        _id
        reviewGroup
      }
    }
    posts(selector: { sunshineNewPosts: {} }, limit: $postLimit, enableTotal: true) {
      results {
        ...SunshinePostsList
      }
      totalCount
    }
    classifiedPosts: posts(selector: { sunshineAutoClassifiedPosts: {} }, limit: $postLimit, enableTotal: true) {
      results {
        ...SunshinePostsList
      }
      totalCount
    }
  }
`);

const ModerationInboxCurationQuery = gql(`
  query ModerationInboxCurationQuery {
    CurationCandidatePosts(limit: 200) {
      results {
        ...SunshineCurationPostsListItem
      }
    }
    LastCuratedDate {
      lastCuratedDate
    }
  }
`);

const ModerationInboxTeamInboxQuery = gql(`
  query ModerationInboxTeamInboxQuery {
    teamInboxConversations: conversations(selector: { teamInboxAwaitingReply: {} }, limit: 200) {
      results {
        ...TeamInboxConversation
      }
    }
    openAppeals: rejectionAppeals(selector: { openAppeals: {} }, limit: 200) {
      results {
        ...RejectionAppealsModerationInfo
      }
    }
  }
`);

const ModerationInboxReportsAndTagsQuery = gql(`
  query ModerationInboxReportsAndTagsQuery {
    reports(selector: { sunshineSidebarReports: {} }, limit: 200) {
      results {
        ...UnclaimedReportsList
      }
    }
    unreviewedTags: tags(selector: { unreviewedTags: {} }, limit: 200) {
      results {
        ...SunshineTagFragment
      }
    }
  }
`);

const TeamInboxDoneQuery = gql(`
  query teamInboxDoneModerationInboxQuery($limit: Int) {
    conversations(selector: { teamInboxDone: {} }, limit: $limit, enableTotal: true) {
      results {
        ...DoneTeamInboxConversation
      }
      totalCount
    }
  }
`);

const DONE_THREADS_PAGE_SIZE = 50;
const REVIEW_QUEUE_LIMIT = 1000;
const initialQueueLimits = { userLimit: 200, postLimit: 100, reviewQueueLimit: REVIEW_QUEUE_LIMIT };
const fullQueueLimits = { userLimit: REVIEW_QUEUE_LIMIT, postLimit: REVIEW_QUEUE_LIMIT, reviewQueueLimit: REVIEW_QUEUE_LIMIT };

const SingleUserSupermodQuery = gql(`
  query singleUserSupermodQuery($documentId: String) {
    user(selector: { _id: $documentId }) {
      result {
        ...SunshineUsersList
      }
    }
  }
`);

const styles = defineStyles('ModerationInbox', (theme: ThemeType) => ({
  root: {
    width: '100%',
    top: "var(--header-height)",
    bottom: 0,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: theme.palette.background.pageActiveAreaBackground,
    overflow: 'hidden',
    position: 'fixed',
    // Portaled template previews can extend past the viewport. Keep the page
    // scrollable without showing an extra scrollbar alongside the sidebar.
    'html:has(&)': {
      ...hideScrollBars,
    },
    // Includes portaled popovers, which render outside the inbox root
    'html:has(&) *': {
      ...hideScrollBars,
    },
  },
  mainContent: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
    minHeight: 0,
    [breakpoints.down('sm')]: {
      flexDirection: 'column',
      overflowY: 'auto',
    },
  },
  teamInboxLayout: {
    overflowX: 'auto',
    '& > $leftPanel': {
      flex: 'var(--supermod-list-panel-flex, 0 0 360px)',
      [breakpoints.down('sm')]: {
        flex: '0 0 100%',
      },
    },
    [breakpoints.down('sm')]: {
      overflowX: 'hidden',
    },
  },
  teamInboxThreadPanel: {
    flex: 'var(--supermod-thread-panel-flex, 1)',
    minWidth: 360,
    overflow: 'hidden',
    borderRight: theme.palette.border.normal,
  },
  teamInboxContentPanel: {
    flex: 1,
    minWidth: 400,
    display: 'flex',
    overflow: 'hidden',
  },
  leftPanel: {
    flex: 'var(--supermod-list-panel-flex, 1)',
    overflow: 'hidden',
    borderRight: theme.palette.border.normal,
    display: 'flex',
    flexDirection: 'row',
    [breakpoints.down('sm')]: {
      flex: '0 0 100%',
      flexDirection: 'column',
      borderRight: 'none',
    },
  },
  undoQueueSection: {
    flex: 'var(--supermod-undo-queue-flex, 0 0 300px)',
    borderRight: theme.palette.border.normal,
    height: '100%',
    overflow: 'auto',
    [breakpoints.down('sm')]: {
      order: 1,
      flex: '0 0 auto',
      height: 'auto',
      maxHeight: '35%',
      borderRight: 'none',
    },
  },
  emptyUndoQueueSection: {
    [breakpoints.down('sm')]: {
      display: 'none',
    },
  },
  inboxListContainer: {
    flex: 1,
    overflow: 'hidden',
    minWidth: 0,
    minHeight: 0,
  },
  postDetailPanel: {
    flex: 1,
    overflow: 'hidden',
  },
  detailPanel: {
    [breakpoints.down('sm')]: {
      flex: '0 0 100%',
      minWidth: 0,
      borderRight: 'none',
      borderBottom: theme.palette.border.normal,
    },
  },
  mobileListMode: {
    [breakpoints.down('sm')]: {
      overflowY: 'hidden',
    },
    '& > $detailPanel': {
      [breakpoints.down('sm')]: {
        display: 'none',
      },
    },
  },
  mobileDetailMode: {
    '& > $leftPanel': {
      [breakpoints.down('sm')]: {
        display: 'none',
      },
    },
  },
  mobileBackBar: {
    display: 'none',
    [breakpoints.down('sm')]: {
      ...theme.typography.commentStyle,
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      flexShrink: 0,
      padding: '10px 12px',
      fontSize: 14,
      color: theme.palette.grey[800],
      backgroundColor: theme.palette.background.paper,
      borderBottom: theme.palette.border.normal,
      cursor: 'pointer',
    },
  },
  mobileBackIcon: {
    height: 18,
    width: 18,
  },
  loading: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
  },
}));

function getPanelFlexStyle(variableName: `--${string}`, width: number | null) {
  return getPanelWidthStyle(variableName, width, px => `0 0 ${px}`);
}

const ModerationInboxInner = ({ queue, curationPosts, teamInboxThreads, reports, tags, lastCuratedDate, queueSnapshotTime, reviewQueueUsers, currentUser }: {
  queue: ModerationQueueSnapshot;
  curationPosts: SunshineCurationPostsListItem[];
  teamInboxThreads: TeamInboxThread[];
  reports: UnclaimedReportsList[];
  tags: SunshineTagFragment[];
  lastCuratedDate: string | null;
  queueSnapshotTime: string;
  reviewQueueUsers: { _id: string; reviewGroup?: ReviewGroup | null }[];
  currentUser: UsersCurrent;
}) => {
  const classes = useStyles(styles);
  const apolloClient = useApolloClient();
  const { flash } = useMessages();
  const [loadingRemaining, setLoadingRemaining] = useState(false);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const { query, pathname } = useSubscribedLocation();
  const urlUserId = typeof query.user === 'string' && query.user ? query.user : null;
  const urlConversationId = typeof query.conversation === 'string' && query.conversation ? query.conversation : null;
  const [state, dispatch] = useReducer(inboxStateReducer, { queue, curationPosts, teamInboxThreads, reports, tags, initialOpenedUserId: urlUserId, initialConversationId: urlConversationId }, createInitialInboxState);
  const [changesSince] = useState(() => new Date(queueSnapshotTime));
  const concurrentModeratorChanges = useConcurrentModeratorChanges(state.loadedUserIds, state.loadedPostIds, changesSince);
  const detailListPanelWidth = usePersistedPanelWidth('detailList');
  const teamInboxListPanelWidth = usePersistedPanelWidth('teamInboxList');
  const teamInboxThreadPanelWidth = usePersistedPanelWidth('teamInboxThread');
  const undoQueuePanelWidth = usePersistedPanelWidth('undoQueue');

  useHydrateModerationPostCache(state.posts);
  useHydrateModerationPostCache(state.classifiedPosts);

  const handleLoadRemaining = useCallback(async () => {
    if (loadingRemaining) return;
    setLoadingRemaining(true);
    try {
      // Keep bulk-load errors out of the initial Suspense query, preserving the inbox and undo state.
      const { data } = await apolloClient.query({
        query: ModerationInboxQueueQuery,
        variables: fullQueueLimits,
        fetchPolicy: 'network-only',
      });
      if (!data) throw new Error('Moderation queue data failed to load');
      dispatch({ type: 'ADD_LOADED_ITEMS', snapshot: getModerationQueueSnapshot(data) });
    } catch (error) {
      flash({ messageString: `Failed to load remaining queue items: ${error instanceof Error ? error.message : String(error)}`, type: 'error' });
    } finally {
      setLoadingRemaining(false);
    }
  }, [apolloClient, flash, loadingRemaining]);

  const navigate = useNavigate();
  const syncedSelection = useRef<{
    urlUserId: string | null;
    openedUserId: string | null;
    writtenUserId?: string | null;
  }>({ urlUserId, openedUserId: state.openedUserId });

  useEffect(() => {
    if (pathname !== '/admin/supermod') return;
    const previous = syncedSelection.current;
    syncedSelection.current = { ...previous, urlUserId, openedUserId: state.openedUserId };

    // Next can restore a cached inbox. Incoming navigation takes precedence over
    // its old selection, without resetting the queue or pending undo actions.
    if (urlUserId !== previous.urlUserId) {
      syncedSelection.current.writtenUserId = undefined;
      if (urlUserId !== previous.writtenUserId) {
        dispatch(urlUserId ? { type: 'OPEN_USER', userId: urlUserId, fromUrl: true } : { type: 'CLOSE_DETAIL' });
        return;
      }
    }
    if (state.openedUserId === previous.openedUserId || state.openedUserId === urlUserId) return;

    // Remember our own URL update so it isn't treated as incoming navigation.
    syncedSelection.current.writtenUserId = state.openedUserId;
    navigate(currentLocation => {
      if (currentLocation.pathname !== '/admin/supermod') return currentLocation.location;
      const search = new URLSearchParams(currentLocation.location.search);
      if (state.openedUserId) {
        search.set('user', state.openedUserId);
      } else {
        search.delete('user');
      }
      return { ...currentLocation.location, search: search.toString() ? `?${search}` : '' };
    }, { replace: true, skipRouter: true });
  }, [urlUserId, pathname, state.openedUserId, navigate]);

  // The inbox tab's focused conversation goes in the URL too, so every conversation has a link.
  const linkedConversationId = state.activeTab === 'inbox' ? state.focusedThreadId : null;
  const syncedConversation = useRef<{
    urlConversationId: string | null;
    linkedConversationId: string | null;
    writtenConversationId?: string | null;
  }>({ urlConversationId, linkedConversationId });

  useEffect(() => {
    if (pathname !== '/admin/supermod') return;
    const previous = syncedConversation.current;
    syncedConversation.current = { ...previous, urlConversationId, linkedConversationId };

    if (urlConversationId !== previous.urlConversationId) {
      syncedConversation.current.writtenConversationId = undefined;
      if (urlConversationId !== previous.writtenConversationId) {
        if (urlConversationId) dispatch({ type: 'FOCUS_THREAD', conversationId: urlConversationId, fromUrl: true });
        return;
      }
    }
    if (linkedConversationId === previous.linkedConversationId || linkedConversationId === urlConversationId) return;

    syncedConversation.current.writtenConversationId = linkedConversationId;
    navigate(currentLocation => {
      if (currentLocation.pathname !== '/admin/supermod') return currentLocation.location;
      const search = new URLSearchParams(currentLocation.location.search);
      if (linkedConversationId) {
        search.set('conversation', linkedConversationId);
      } else {
        search.delete('conversation');
      }
      return { ...currentLocation.location, search: search.toString() ? `?${search}` : '' };
    }, { replace: true, skipRouter: true });
  }, [urlConversationId, pathname, linkedConversationId, navigate]);

  const needsDirectUser = !!state.openedUserId && !state.users.some(user => user._id === state.openedUserId);
  const directUserResult = useQuery(SingleUserSupermodQuery, {
    variables: { documentId: state.openedUserId },
    skip: !needsDirectUser,
    ssr: false,
  });
  const directUser = directUserResult.data?.user?.result;
  useEffect(() => {
    if (!needsDirectUser || !directUser || directUser._id !== state.openedUserId) return;
    const queuedUser = reviewQueueUsers.find(user => user._id === directUser._id);
    dispatch({ type: 'LOAD_LINKED_USER', user: directUser, unloadedGroup: queuedUser ? queuedUser.reviewGroup ?? 'unknown' : null });
  }, [needsDirectUser, directUser, state.openedUserId, reviewQueueUsers]);

  const groupedUsers = useMemo(() => groupBy(state.users, user => getUserReviewGroup(user)), [state.users]);

  const orderedGroups = useMemo(() => getOrderedGroups(groupedUsers), [groupedUsers]);

  const allOrderedUsers = useMemo(() => orderedGroups.map(([_, users]) => users).flat(), [orderedGroups]);

  const filteredGroups = useMemo(() => {
    if (state.activeTab === 'all') {
      return orderedGroups;
    }
    return orderedGroups.filter(([group]) => group === state.activeTab);
  }, [orderedGroups, state.activeTab]);

  const orderedUsers = useMemo(() => filteredGroups.map(([_, users]) => users).flat(), [filteredGroups]);

  const curationNoticeCount = useMemo(() => sumBy(state.curationPosts, p => p.curationNotices?.length ?? 0), [state.curationPosts]);

  const visibleTabs = useMemo(
    (): TabInfo[] => getVisibleTabsInOrder(groupedUsers, allOrderedUsers.length, state.posts.length, state.classifiedPosts.length, curationNoticeCount, state.teamInboxThreads.length, state.reports.length, state.tags.length, state.unloadedCounts),
    [groupedUsers, allOrderedUsers.length, state.posts.length, state.classifiedPosts.length, curationNoticeCount, state.teamInboxThreads.length, state.reports.length, state.tags.length, state.unloadedCounts]
  );

  const openedUser = useMemo(() => {
    if (!state.openedUserId) return null;
    return allOrderedUsers.find(u => u._id === state.openedUserId) ?? null;
  }, [state.openedUserId, allOrderedUsers]);

  const sidebarUser = useMemo(() => {
    if (state.openedUserId) return openedUser;
    if (state.focusedUserId) {
      return allOrderedUsers.find(u => u._id === state.focusedUserId) ?? null;
    }
    return null;
  }, [openedUser, state.openedUserId, state.focusedUserId, allOrderedUsers]);

  const focusedPost = useMemo(() => {
    if (!state.focusedPostId) return null;
    const allPosts = [...state.posts, ...state.classifiedPosts];
    return allPosts.find(p => p._id === state.focusedPostId) ?? null;
  }, [state.focusedPostId, state.posts, state.classifiedPosts]);

  const focusedCurationPost = useMemo(() => {
    if (!state.focusedPostId || state.activeTab !== 'curation') return null;
    return state.curationPosts.find(p => p._id === state.focusedPostId) ?? null;
  }, [state.focusedPostId, state.activeTab, state.curationPosts]);

  const focusedThread = useMemo(() => {
    return [...state.teamInboxThreads, ...state.doneTeamInboxThreads]
      .find(thread => thread.conversation._id === state.focusedThreadId) ?? null;
  }, [state.focusedThreadId, state.teamInboxThreads, state.doneTeamInboxThreads]);

  const focusedReport = useMemo(() => {
    return state.reports.find(report => report._id === state.focusedReportId) ?? null;
  }, [state.focusedReportId, state.reports]);

  const focusedTag = useMemo(() => {
    return state.tags.find(tag => tag._id === state.focusedTagId) ?? null;
  }, [state.focusedTagId, state.tags]);

  const [doneThreadsLimit, setDoneThreadsLimit] = useState(DONE_THREADS_PAGE_SIZE);
  const { data: doneThreadsData, loading: doneThreadsLoading, error: doneThreadsError } = useQuery(TeamInboxDoneQuery, {
    variables: { limit: doneThreadsLimit },
    skip: !state.showDoneTeamInboxThreads,
    fetchPolicy: 'cache-and-network',
  });
  useEffect(() => {
    const conversations = doneThreadsData?.conversations?.results;
    if (conversations) {
      dispatch({ type: 'SET_DONE_THREADS', conversations });
    }
  }, [doneThreadsData]);
  const hasMoreDoneThreads = (doneThreadsData?.conversations?.totalCount ?? 0) > (doneThreadsData?.conversations?.results.length ?? 0);

  const handleToggleShowDoneThreads = useCallback(() => {
    dispatch({ type: 'SET_SHOW_DONE_THREADS', show: !state.showDoneTeamInboxThreads });
  }, [state.showDoneTeamInboxThreads]);

  const handleLoadMoreDoneThreads = useCallback(() => setDoneThreadsLimit(limit => limit + DONE_THREADS_PAGE_SIZE), []);

  const handleOpenUser = useCallback((userId: string) => dispatch({ type: 'OPEN_USER', userId }), []);

  const handleFocusPost = useCallback((postId: string) => {
    dispatch({ type: 'FOCUS_POST', postId });
    setMobileDetailOpen(true);
  }, []);

  const handleCloseDetail = useCallback(() => dispatch({ type: 'CLOSE_DETAIL' }), []);

  const handleNextUser = useCallback(() => dispatch({ type: 'NEXT_USER' }), []);

  const handlePrevUser = useCallback(() => dispatch({ type: 'PREV_USER' }), []);

  const handleNextPost = useCallback(() => dispatch({ type: 'NEXT_POST' }), []);

  const handlePrevPost = useCallback(() => dispatch({ type: 'PREV_POST' }), []);

  const handleFocusThread = useCallback((conversationId: string) => {
    dispatch({ type: 'FOCUS_THREAD', conversationId });
    setMobileDetailOpen(true);
  }, []);

  const handleNextThread = useCallback(() => dispatch({ type: 'NEXT_THREAD' }), []);

  const handlePrevThread = useCallback(() => dispatch({ type: 'PREV_THREAD' }), []);

  const handleFocusReport = useCallback((reportId: string) => {
    dispatch({ type: 'FOCUS_REPORT', reportId });
    setMobileDetailOpen(true);
  }, []);

  const handleNextReport = useCallback(() => dispatch({ type: 'NEXT_REPORT' }), []);

  const handlePrevReport = useCallback(() => dispatch({ type: 'PREV_REPORT' }), []);

  const handleFocusTag = useCallback((tagId: string) => {
    dispatch({ type: 'FOCUS_TAG', tagId });
    setMobileDetailOpen(true);
  }, []);

  const handleNextTag = useCallback(() => dispatch({ type: 'NEXT_TAG' }), []);

  const handlePrevTag = useCallback(() => dispatch({ type: 'PREV_TAG' }), []);

  const handleTabChange = useCallback((newTab: TabId) => {
    dispatch({ type: 'CHANGE_TAB', tab: newTab });
    setMobileDetailOpen(false);
  }, []);

  const handleMobileBack = useCallback(() => {
    if (state.openedUserId) {
      dispatch({ type: 'CLOSE_DETAIL' });
    } else {
      setMobileDetailOpen(false);
    }
  }, [state.openedUserId]);

  const handleNextTab = useCallback(() => dispatch({ type: 'NEXT_TAB' }), []);

  const handlePrevTab = useCallback(() => dispatch({ type: 'PREV_TAB' }), []);

  const addToUndoQueue = useCallback((actionLabel: string, executeAction: () => Promise<void>) => {
    // Remove the current user (either opened or focused) from the queue and add to undo queue
    const userIdToRemove = state.openedUserId ?? state.focusedUserId;
    if (userIdToRemove) {
      const user = allOrderedUsers.find(u => u._id === userIdToRemove);
      if (user) {
        const now = Date.now();
        
        // Create timeout that will execute the action and move to history
        const timeoutId = setTimeout(() => {
          dispatch({ type: 'EXPIRE_UNDO_ITEM', userId: user._id });
          void executeAction();
        }, UNDO_QUEUE_DURATION);
        
        dispatch({
          type: 'ADD_TO_UNDO_QUEUE',
          item: {
            user,
            actionLabel,
            timestamp: now,
            expiresAt: now + UNDO_QUEUE_DURATION,
            timeoutId,
            executeAction,
            sourceTab: state.activeTab,
            wasDetailView: !!state.openedUserId,
          },
        });
        dispatch({ type: 'REMOVE_USER', userId: userIdToRemove });
      }
    }
  }, [state.openedUserId, state.focusedUserId, state.activeTab, allOrderedUsers]);

  const isPostsTab = state.activeTab === 'posts' || state.activeTab === 'classifiedPosts';
  const isCurationTab = state.activeTab === 'curation';
  const isInboxTab = state.activeTab === 'inbox';
  const isReportsTab = state.activeTab === 'reports';
  const isTagsTab = state.activeTab === 'tags';
  const tabHasFocusedDetailItem: Partial<Record<TabId, boolean>> = {
    posts: !!focusedPost,
    classifiedPosts: !!focusedPost,
    curation: !!focusedCurationPost,
    inbox: !!focusedThread,
    reports: !!focusedReport,
    tags: !!focusedTag,
  };
  const hasFocusedDetailItem = !!tabHasFocusedDetailItem[state.activeTab];
  const showMobileDetail = !!state.openedUserId || (mobileDetailOpen && hasFocusedDetailItem && !isUserTab(state.activeTab));

  const { posts: userPosts, comments: userComments } = useModeratedUserContents(openedUser?._id ?? '');

  const showTeamInboxPanels = isInboxTab && !state.openedUserId;
  const showDetailPanel = !openedUser && (isPostsTab || isReportsTab || isTagsTab || isCurationTab);
  const listPanelWidth = showTeamInboxPanels ? teamInboxListPanelWidth : detailListPanelWidth;
  const showListDivider = showTeamInboxPanels || showDetailPanel;

  return (
    <ConcurrentModeratorChangesContext.Provider value={concurrentModeratorChanges}>
    <CoreTagsKeyboardProvider>
    <div className={classes.root}>
      {isInboxTab ? (
        <CurationKeyboardHandler
          onNextPost={handleNextThread}
          onPrevPost={handlePrevThread}
          onNextTab={handleNextTab}
          onPrevTab={handlePrevTab}
        />
      ) : isReportsTab ? (
        <ModerationReportKeyboardHandler
          onNextReport={handleNextReport}
          onPrevReport={handlePrevReport}
          onNextTab={handleNextTab}
          onPrevTab={handlePrevTab}
          selectedReport={focusedReport}
          currentUser={currentUser}
          dispatch={dispatch}
        />
      ) : isTagsTab ? (
        <ModerationTagKeyboardHandler
          onNextTag={handleNextTag}
          onPrevTag={handlePrevTag}
          onNextTab={handleNextTab}
          onPrevTab={handlePrevTab}
          selectedTag={focusedTag}
          currentUser={currentUser}
          dispatch={dispatch}
        />
      ) : isCurationTab ? (
        <CurationKeyboardHandler
          onNextPost={handleNextPost}
          onPrevPost={handlePrevPost}
          onNextTab={handleNextTab}
          onPrevTab={handlePrevTab}
        />
      ) : isPostsTab ? (
        <ModerationPostKeyboardHandler
          onNextPost={handleNextPost}
          onPrevPost={handlePrevPost}
          onNextTab={handleNextTab}
          onPrevTab={handlePrevTab}
          selectedPost={focusedPost}
          currentUser={currentUser}
          dispatch={dispatch}
        />
      ) : (
        <ModerationUserKeyboardHandler
          onNextUser={handleNextUser}
          onPrevUser={handlePrevUser}
          onNextTab={handleNextTab}
          onPrevTab={handlePrevTab}
          onOpenDetail={() => {
            if (state.focusedUserId && !state.openedUserId) {
              handleOpenUser(state.focusedUserId);
            } else if (!state.focusedUserId && orderedUsers.length > 0) {
              handleOpenUser(orderedUsers[0]._id);
            }
          }}
          onCloseDetail={handleCloseDetail}
          selectedUser={sidebarUser}
          selectedContentIndex={state.focusedContentIndex}
          currentUser={currentUser}
          addToUndoQueue={addToUndoQueue}
          undoQueue={state.undoQueue}
          isDetailView={!!state.openedUserId}
          onFocusRejectTab={() => dispatch({ type: 'SET_SIDEBAR_TAB', tab: 'reject' })}
          dispatch={dispatch}
        />
      )}
      {showMobileDetail && (
        <div className={classes.mobileBackBar} onClick={handleMobileBack}>
          <ArrowBackIcon className={classes.mobileBackIcon} />
          Back to queue
        </div>
      )}
      {!state.openedUserId && (
        <ModerationTabs
          tabs={visibleTabs}
          activeTab={state.activeTab}
          onTabChange={handleTabChange}
          lastCuratedDate={lastCuratedDate}
        />
      )}
      <div className={classNames(classes.mainContent, {
        [classes.teamInboxLayout]: showTeamInboxPanels,
        [classes.mobileListMode]: !showMobileDetail,
        [classes.mobileDetailMode]: showMobileDetail && !state.openedUserId,
      })}>
        <div
          className={classes.leftPanel}
          style={showListDivider ? getPanelFlexStyle('--supermod-list-panel-flex', listPanelWidth.width) : undefined}
        >
          {needsDirectUser ? (
            <div className={classes.loading}>
              {directUserResult.loading || (directUser?._id === state.openedUserId) ? <Loading /> : <>
                <ErrorMessage message={directUserResult.error && !isMissingDocumentError(directUserResult.error)
                  ? directUserResult.error.message
                  : "This user could not be found."} />
                <Button onClick={() => {
                  // The query result above displays failed retries.
                  void directUserResult.refetch().catch(() => {});
                }}>Retry</Button>
                <Button onClick={handleCloseDetail}>Back to queue</Button>
              </>}
            </div>
          ) : openedUser ? (
            <ModerationUserDetailView 
              currentUser={currentUser}
              user={openedUser}
              posts={userPosts}
              comments={userComments}
              focusedContentIndex={state.focusedContentIndex}
              runningLlmCheckId={state.runningLlmCheckId}
              sidebarTab={state.sidebarTab}
              addToUndoQueue={addToUndoQueue}
              dispatch={dispatch}
              state={state}
            />
          ) : (
            <>
              {isUserTab(state.activeTab) && <>
                <div
                  className={classNames(classes.undoQueueSection, { [classes.emptyUndoQueueSection]: state.undoQueue.length === 0 })}
                  style={getPanelFlexStyle('--supermod-undo-queue-flex', undoQueuePanelWidth.width)}
                >
                  <ModerationUndoHistory
                    undoQueue={state.undoQueue}
                    dispatch={dispatch}
                  />
                </div>
                <ModerationPanelDivider panelWidth={undoQueuePanelWidth} resizes="previous" />
              </>}
              <div className={classes.inboxListContainer}>
                <ModerationInboxList
                  userGroups={filteredGroups}
                  posts={state.activeTab === 'classifiedPosts' ? state.classifiedPosts : state.posts}
                  curationPosts={state.curationPosts}
                  teamInboxThreads={state.teamInboxThreads}
                  doneTeamInboxThreads={state.showDoneTeamInboxThreads ? state.doneTeamInboxThreads : null}
                  doneTeamInboxThreadsLoading={doneThreadsLoading}
                  doneTeamInboxThreadsError={doneThreadsError?.message}
                  hasMoreDoneTeamInboxThreads={hasMoreDoneThreads}
                  onToggleShowDoneThreads={handleToggleShowDoneThreads}
                  onLoadMoreDoneThreads={handleLoadMoreDoneThreads}
                  reports={state.reports}
                  tags={state.tags}
                  focusedUserId={state.focusedUserId}
                  focusedPostId={state.focusedPostId}
                  focusedThreadId={state.focusedThreadId}
                  focusedReportId={state.focusedReportId}
                  focusedTagId={state.focusedTagId}
                  onFocusUser={handleOpenUser}
                  onOpenUser={handleOpenUser}
                  onFocusPost={handleFocusPost}
                  onFocusThread={handleFocusThread}
                  onFocusReport={handleFocusReport}
                  onFocusTag={handleFocusTag}
                  activeTab={state.activeTab}
                  unloadedCount={state.unloadedCounts[state.activeTab] ?? 0}
                  onLoadUnloaded={handleLoadRemaining}
                  loadingUnloaded={loadingRemaining}
                />
              </div>
            </>
          )}
        </div>
        {showListDivider && <ModerationPanelDivider panelWidth={listPanelWidth} resizes="previous" />}
        {isPostsTab && !openedUser && (
          <div className={classNames(classes.postDetailPanel, classes.detailPanel)}>
            <ModerationPostSidebar
              post={focusedPost}
              currentUser={currentUser}
              dispatch={dispatch}
            />
          </div>
        )}
        {showTeamInboxPanels && (
          <>
            <div
              className={classNames(classes.teamInboxThreadPanel, classes.detailPanel)}
              style={getPanelFlexStyle('--supermod-thread-panel-flex', teamInboxThreadPanelWidth.width)}
            >
              <TeamInboxThreadView
                key={focusedThread?.conversation._id}
                thread={focusedThread}
                currentUser={currentUser}
                dispatch={dispatch}
              />
            </div>
            <ModerationPanelDivider panelWidth={teamInboxThreadPanelWidth} resizes="previous" />
            <div className={classNames(classes.teamInboxContentPanel, classes.detailPanel)}>
              <TeamInboxContentPane key={focusedThread?.conversation._id} thread={focusedThread} />
            </div>
          </>
        )}
        {isReportsTab && !openedUser && (
          <div className={classNames(classes.postDetailPanel, classes.detailPanel)}>
            <ModerationReportView
              report={focusedReport}
              currentUser={currentUser}
              dispatch={dispatch}
            />
          </div>
        )}
        {isTagsTab && !openedUser && (
          <div className={classNames(classes.postDetailPanel, classes.detailPanel)}>
            <ModerationTagView
              tag={focusedTag}
              currentUser={currentUser}
              dispatch={dispatch}
            />
          </div>
        )}
        {isCurationTab && !openedUser && (
          <div className={classNames(classes.postDetailPanel, classes.detailPanel)}>
            <CurationPostView
              post={focusedCurationPost}
              currentUser={currentUser}
            />
          </div>
        )}
      </div>
    </div>
    </CoreTagsKeyboardProvider>
    </ConcurrentModeratorChangesContext.Provider>
  );
};

// Mount only once the initial queries have succeeded, so reducer initialization
// never runs against an incomplete queue.
const ModerationInboxReady = ({ currentUser, data, curationData, teamInboxData, reportsAndTagsData }: {
  currentUser: UsersCurrent;
  data: ModerationInboxQueueQueryQuery;
  curationData: ModerationInboxCurationQueryQuery;
  teamInboxData: ModerationInboxTeamInboxQueryQuery;
  reportsAndTagsData: ModerationInboxReportsAndTagsQueryQuery;
}) => {
  const queue = useMemo(() => getModerationQueueSnapshot(data), [data]);
  const teamInboxThreads = useMemo(() => getTeamInboxThreads(
    teamInboxData.teamInboxConversations?.results ?? [],
    teamInboxData.openAppeals?.results ?? [],
  ), [teamInboxData]);

  // Pre-fetch core tags for the posts tab.
  useCoreTags({ ssr: false });

  return <ModerationInboxInner
    queue={queue}
    curationPosts={curationData.CurationCandidatePosts?.results ?? []}
    teamInboxThreads={teamInboxThreads}
    reports={reportsAndTagsData.reports?.results ?? []}
    tags={reportsAndTagsData.unreviewedTags?.results ?? []}
    lastCuratedDate={curationData.LastCuratedDate.lastCuratedDate}
    queueSnapshotTime={data.supermodQueueSnapshotTime}
    reviewQueueUsers={data.reviewQueueUsers?.results ?? []}
    currentUser={currentUser}
  />;
};

const ModerationInboxLoader = ({ currentUser }: { currentUser: UsersCurrent }) => {
  const classes = useStyles(styles);
  const { flash } = useMessages();

  // This interactive inbox loads its queries in parallel on the client. Regular
  // queries expose refresh errors without throwing away the mounted inbox.
  const queueResult = useQuery(ModerationInboxQueueQuery, {
    variables: initialQueueLimits,
    fetchPolicy: 'cache-and-network',
    ssr: false,
  });
  const curationResult = useQuery(ModerationInboxCurationQuery, {
    fetchPolicy: 'cache-and-network',
    ssr: false,
  });
  const teamInboxResult = useQuery(ModerationInboxTeamInboxQuery, {
    fetchPolicy: 'cache-and-network',
    ssr: false,
  });
  const reportsAndTagsResult = useQuery(ModerationInboxReportsAndTagsQuery, {
    fetchPolicy: 'cache-and-network',
    ssr: false,
  });
  const data = queueResult.data ?? queueResult.previousData;
  const curationData = curationResult.data ?? curationResult.previousData;
  const teamInboxData = teamInboxResult.data ?? teamInboxResult.previousData;
  const reportsAndTagsData = reportsAndTagsResult.data ?? reportsAndTagsResult.previousData;
  const hasData = !!data && !!curationData && !!teamInboxData && !!reportsAndTagsData;
  const queueError = queueResult.error;
  const curationError = curationResult.error;
  const teamInboxError = teamInboxResult.error;
  const reportsAndTagsError = reportsAndTagsResult.error;

  useEffect(() => {
    if (!hasData) return;
    const errors = [queueError, curationError, teamInboxError, reportsAndTagsError].filter(error => !!error);
    if (errors.length) {
      flash({ messageString: `Failed to refresh moderation inbox: ${errors.map(error => error.message).join('; ')}`, type: 'error' });
    }
  }, [hasData, queueError, curationError, teamInboxError, reportsAndTagsError, flash]);

  if (!data || !curationData || !teamInboxData || !reportsAndTagsData) {
    return <div className={classes.loading}>
      {queueError && <ErrorMessage message={queueError.message} />}
      {curationError && <ErrorMessage message={curationError.message} />}
      {teamInboxError && <ErrorMessage message={teamInboxError.message} />}
      {reportsAndTagsError && <ErrorMessage message={reportsAndTagsError.message} />}
      {queueError || curationError || teamInboxError || reportsAndTagsError
        ? <Button
            disabled={queueResult.loading || curationResult.loading || teamInboxResult.loading || reportsAndTagsResult.loading}
            // Query results above display failures, including failed retries.
            onClick={() => Promise.allSettled([queueResult.refetch(), curationResult.refetch(), teamInboxResult.refetch(), reportsAndTagsResult.refetch()])}
          >Retry</Button>
        : <Loading />}
    </div>;
  }

  return <ModerationInboxReady currentUser={currentUser} data={data} curationData={curationData} teamInboxData={teamInboxData} reportsAndTagsData={reportsAndTagsData} />;
};

const ModerationInbox = () => {
  const currentUser = useCurrentUser();
  if (!currentUser || !userIsAdminOrMod(currentUser)) return null;
  return <ModerationInboxLoader currentUser={currentUser} />;
};

export default ModerationInbox;
