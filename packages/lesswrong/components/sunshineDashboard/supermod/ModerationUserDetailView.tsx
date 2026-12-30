import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import FormatDate from '@/components/common/FormatDate';
import UsersName from '@/components/users/UsersName';
import ModerationContentList from './ModerationContentList';
import ModerationContentDetail from './ModerationContentDetail';
import type { InboxAction, InboxState } from './inboxReducer';
import ModerationSidebar from './ModerationSidebar';
import ModerationUndoHistory from './ModerationUndoHistory';
import ModerationUserInfoColumn from './ModerationUserInfoColumn';
import type { SelectedSidebarTab } from './sidebarTabs';
import { getModerationContentItems, getNextUnapprovedContentIndex, isMapPin, type ContentItem } from './helpers';
import ConcurrentModeratorChangeIndicator from './ConcurrentModeratorChangeIndicator';
import ModerationMobileUserActionBar from './ModerationMobileUserActionBar';
import ReviewTriggerBadge from './ReviewTriggerBadge';
import { getDisplayedReasonForGroupAssignment } from './groupings';
import ModerationPanelDivider, { getPanelWidthStyle, usePersistedPanelWidth } from './ModerationPanelDivider';
import { getBrowserLocalStorage, safeStorageGetItem, safeStorageSetItem } from '@/components/editor/localStorageHandlers';
import ForumIcon from '@/components/common/ForumIcon';
import { getAppealStatusByContentId, type TeamInboxThread } from './teamInboxThreads';
import { SCROLLBARS_PRETTY_CLASSES } from '@/components/common/scrollbarStyles';

const USER_PANEL_KEY = 'supermod.panelOpen.userColumn';
const USER_PANEL_TOGGLE_CLASSES = "inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-sm border border-grey-alpha/20 bg-transparent px-2 py-0.5 text-[12px] text-grey-700 hover:bg-grey-alpha/8 max-md:hidden";
const CONTENT_LIST_COLUMN_CLASSES = "min-w-0 border-r border-r-grey-alpha/20 max-md:border-r-0 max-md:border-b max-md:border-b-grey-alpha/20";

const ModerationUserDetailView = ({ 
  user,
  posts,
  comments,
  contentLoading,
  inboxThreads,
  focusedContentIndex,
  runningLlmCheckId,
  sidebarTab,
  addToUndoQueue,
  dispatch,
  state,
  currentUser,
}: {
  user: SunshineUsersList;
  posts: SunshinePostsList[];
  comments: SunshineCommentsList[];
  contentLoading: boolean;
  inboxThreads: TeamInboxThread[];
  focusedContentIndex: number;
  runningLlmCheckId: string | null;
  sidebarTab: SelectedSidebarTab;
  addToUndoQueue: (actionLabel: string, executeAction: () => Promise<void>) => void;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
  state: InboxState;
  currentUser: UsersCurrent;
}) => {
  const [mobileSidebarUserId, setMobileSidebarUserId] = useState<string | null>(null);
  const mobileSidebarOpen = mobileSidebarUserId === user._id;
  const likelyReviewTrigger = getDisplayedReasonForGroupAssignment(user);
  const rootRef = useRef<HTMLDivElement>(null);
  const [userPanelOpen, setUserPanelOpen] = useState(() => safeStorageGetItem(getBrowserLocalStorage(), USER_PANEL_KEY) === 'true');
  const toggleUserPanel = () => {
    setUserPanelOpen(!userPanelOpen);
    safeStorageSetItem(getBrowserLocalStorage(), USER_PANEL_KEY, String(!userPanelOpen));
  };

  const userColumnWidth = usePersistedPanelWidth('userColumn');
  const contentListColumnWidth = usePersistedPanelWidth('contentListColumn');
  const sidebarColumnWidth = usePersistedPanelWidth('sidebarColumn');
  const columnWidthStyle = {
    ...getPanelWidthStyle('--supermod-user-column-width', userColumnWidth.width),
    ...getPanelWidthStyle('--supermod-content-list-column-width', contentListColumnWidth.width),
    ...getPanelWidthStyle('--supermod-sidebar-column-width', sidebarColumnWidth.width),
  };

  useEffect(() => {
    rootRef.current?.scrollTo({ top: 0 });
  }, [user._id]);

  const setSidebarTab = useCallback(
    (tab: SelectedSidebarTab) => dispatch({ type: 'SET_SIDEBAR_TAB', tab }),
    [dispatch]
  );

  const allContent = useMemo(
    () => getModerationContentItems(user, posts, comments),
    [user, posts, comments],
  );

  const appealStatusByContentId = useMemo(() => getAppealStatusByContentId(inboxThreads), [inboxThreads]);

  // Selects the content an open appeal disputes, once per user, after their content has loaded
  const appealSelectedUserIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (contentLoading || appealSelectedUserIdRef.current === user._id) return;
    appealSelectedUserIdRef.current = user._id;
    const appealedContentIndex = allContent.findIndex(item => appealStatusByContentId.get(item._id) === 'open');
    if (appealedContentIndex !== -1) {
      dispatch({ type: 'OPEN_CONTENT', contentIndex: appealedContentIndex });
    }
  }, [contentLoading, user._id, allContent, appealStatusByContentId, dispatch]);

  const focusedItem = useMemo(() =>
    allContent[focusedContentIndex] || null,
    [allContent, focusedContentIndex]
  );
  const focusedContent = focusedItem && !isMapPin(focusedItem) ? focusedItem : null;

  const handleContentRejectStart = useCallback((content: ContentItem) => {
    const nextContentIndex = getNextUnapprovedContentIndex(allContent, content._id);
    if (nextContentIndex !== null) {
      dispatch({ type: 'OPEN_CONTENT', contentIndex: nextContentIndex });
    }
  }, [allContent, dispatch]);

  return (
    <div className="flex h-full w-full min-w-0 flex-col bg-paper max-md:overflow-y-auto" ref={rootRef}>
      <div className={classNames(
        "hidden flex-wrap items-center gap-2 border-b border-grey-alpha/20 bg-grey-50 px-3 py-2.5 text-[13px] text-grey-600 max-md:flex",
        !userPanelOpen && "md:box-border md:flex md:h-9 md:shrink-0 md:flex-nowrap md:overflow-hidden md:px-3 md:py-0 md:whitespace-nowrap",
      )}>
        {!userPanelOpen && <button
          type="button"
          className={classNames(USER_PANEL_TOGGLE_CLASSES, "type-comment")}
          onClick={toggleUserPanel}
          aria-expanded={false}
          title="Show the user's notes, stats and bio"
        >
          <ForumIcon icon="ThickChevronRight" className="[--icon-size:11px]" />
          User details
        </button>}
        <span className="text-[16px] font-semibold text-grey-900"><UsersName user={user} /></span>
        {likelyReviewTrigger && <ReviewTriggerBadge badge={likelyReviewTrigger} />}
        <span>{user.karma} karma</span>
        <FormatDate date={user.createdAt} />
      </div>
      <div className={classNames(
        "grid grid-cols-[minmax(0,1fr)] md:min-h-0 md:flex-1 md:grid-rows-[minmax(0,1fr)]",
        userPanelOpen ? "md:grid-cols-[minmax(150px,var(--supermod-user-column-width,300px))_0_minmax(150px,var(--supermod-content-list-column-width,1fr))_0_minmax(150px,1fr)_0_minmax(150px,var(--supermod-sidebar-column-width,400px))]" : "md:grid-cols-[minmax(150px,var(--supermod-content-list-column-width,1fr))_0_minmax(150px,1fr)_0_minmax(150px,var(--supermod-sidebar-column-width,400px))]",
      )} style={columnWidthStyle}>
        <div className={classNames(
          "flex flex-col border-r border-r-grey-alpha/20 max-md:order-1 max-md:border-r-0 max-md:border-b max-md:border-b-grey-alpha/20",
          !userPanelOpen && "md:hidden",
        )}>
          <div className="shrink-0 border-b border-grey-alpha/20 bg-grey-50 px-3.5 py-1.5 max-md:hidden">
            <button
              type="button"
              className={classNames(USER_PANEL_TOGGLE_CLASSES, "type-comment")}
              onClick={toggleUserPanel}
              aria-expanded={true}
            >
              <ForumIcon icon="ThickChevronLeft" className="[--icon-size:11px]" />
              Hide user details
            </button>
          </div>
          <ModerationUserInfoColumn
            user={user}
            posts={posts}
            comments={comments}
            currentUser={currentUser}
            dispatch={dispatch}
          />
          <div
            // Sits flush against the bottom of the column, taking only the height its
            // contents need, so the rest goes to the user info above it.
            className="mt-auto shrink-0 max-md:hidden"
          >
            <ModerationUndoHistory
              undoQueue={state.undoQueue}
              dispatch={dispatch}
            />
          </div>
        </div>
        {userPanelOpen && <ModerationPanelDivider panelWidth={userColumnWidth} resizes="previous" />}
        <div className={classNames(SCROLLBARS_PRETTY_CLASSES, CONTENT_LIST_COLUMN_CLASSES)}>
          <ModerationContentList
            items={allContent}
            title="Content"
            focusedItemId={allContent[focusedContentIndex]?._id ?? null}
            runningLlmCheckId={runningLlmCheckId}
            appealStatusByContentId={appealStatusByContentId}
            dispatch={dispatch}
          />
        </div>
        <ModerationPanelDivider panelWidth={contentListColumnWidth} resizes="previous" />
        <div className={classNames(SCROLLBARS_PRETTY_CLASSES, CONTENT_LIST_COLUMN_CLASSES)}>
          <ModerationContentDetail item={focusedItem} />
        </div>
        <ModerationPanelDivider panelWidth={sidebarColumnWidth} resizes="next" />
        <div className={classNames(
          "flex flex-col",
          mobileSidebarOpen ? "max-md:fixed max-md:inset-x-0 max-md:top-(--header-height) max-md:bottom-0 max-md:z-3 max-md:flex max-md:bg-paper" : "max-md:hidden",
        )}>
          <div className="hidden max-md:flex max-md:shrink-0 max-md:items-center max-md:justify-between max-md:border-b max-md:border-grey-alpha/20 max-md:px-3 max-md:py-2.5 max-md:text-[14px] max-md:font-semibold">
            <span>All actions</span>
            <span className="cursor-pointer text-primary-main" onClick={() => setMobileSidebarUserId(null)}>Close</span>
          </div>
          <ConcurrentModeratorChangeIndicator documentId={user._id} variant="banner" />
          <div
            // Takes the column height left below the concurrent-change banner
            className="min-h-0 flex-1"
          >
            <ModerationSidebar
              user={user}
              currentUser={currentUser}
              posts={posts}
              comments={comments}
              focusedContent={focusedContent}
              inboxThreads={inboxThreads}
              inboxOnly={state.activeTab === 'inbox' && inboxThreads.length > 0}
              sidebarTab={sidebarTab}
              setSidebarTab={setSidebarTab}
              addToUndoQueue={addToUndoQueue}
              dispatch={dispatch}
              onContentRejectStart={handleContentRejectStart}
            />
          </div>
        </div>
      </div>
      <div className="hidden max-md:contents">
        <ModerationMobileUserActionBar
          user={user}
          currentUser={currentUser}
          undoQueue={state.undoQueue}
          addToUndoQueue={addToUndoQueue}
          dispatch={dispatch}
          onOpenMore={() => setMobileSidebarUserId(user._id)}
        />
      </div>
    </div>
  );
};

export default ModerationUserDetailView;
