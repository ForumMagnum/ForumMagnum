import { createInitialInboxState, inboxStateReducer, type InboxState, type UndoHistoryItem } from '@/components/sunshineDashboard/supermod/inboxReducer';
import type { TeamInboxThread } from '@/components/sunshineDashboard/supermod/teamInboxThreads';
import { DEFAULT_SIDEBAR_TAB } from '@/components/sunshineDashboard/supermod/sidebarTabs';
import {
  UNREVIEWED_FIRST_POST,
  MANUAL_FLAG_ALERT,
  UNREVIEWED_BIO_UPDATE,
  STRICTER_COMMENT_AUTOMOD_RATE_LIMIT,
  MANUAL_NEEDS_REVIEW,
  SNOOZE_EXPIRED,
} from '../lib/collections/moderatorActions/constants';

const moderatorActionTypes: Record<ReviewGroup, ModeratorActionType> = {
  newContent: UNREVIEWED_FIRST_POST,
  highContext: MANUAL_FLAG_ALERT,
  maybeSpam: UNREVIEWED_BIO_UPDATE,
  automod: STRICTER_COMMENT_AUTOMOD_RATE_LIMIT,
  snoozeExpired: SNOOZE_EXPIRED,
  unknown: MANUAL_NEEDS_REVIEW,
};

function createMockUser(
  id: string,
  reviewGroup: ReviewGroup,
  partialUser?: Partial<SunshineUsersList>
): SunshineUsersList {
  const baseUser = {
    __typename: 'User' as const,
    _id: id,
    username: `user${id}`,
    displayName: `User ${id}`,
    createdAt: new Date().toISOString(),
    needsReview: true,
    reviewedByUserId: null,
    moderatorActions: [],
    sunshineFlagged: false,
    karma: 0,
    postCount: 0,
    commentCount: 0,
    pendingPostCount: 1,
    pendingCommentCount: 0,
    oldestPendingContentAt: '2026-01-01T00:00:00.000Z',
    usersContactedBeforeReview: [],
    rejectedContentCount: 0,
    htmlBio: '',
    lastRemovedFromReviewQueueAt: null,
  };

  return {
    ...baseUser,
    reviewGroup,
    moderatorActions: [{
      __typename: 'ModeratorAction' as const,
      _id: `action-${id}`,
      type: moderatorActionTypes[reviewGroup],
      createdAt: new Date().toISOString(),
      endedAt: null,
      active: true,
      userId: id,
      user: baseUser as unknown as UsersMinimumInfo,
    }],
    ...partialUser,
  } as SunshineUsersList;
}

function createUndoItem(
  user: SunshineUsersList,
  overrides?: Partial<UndoHistoryItem>
): UndoHistoryItem {
  return {
    user,
    actionLabel: 'Approved',
    timestamp: 0,
    expiresAt: 0,
    timeoutId: setTimeout(() => {}, 0),
    executeAction: async () => {},
    sourceTab: 'all',
    wasDetailView: false,
    ...overrides,
  };
}

function createMockReport(id: string): UnclaimedReportsList {
  return {
    __typename: 'Report',
    _id: id,
    userId: 'reporter',
    commentId: null,
    postId: null,
    closedAt: null,
    createdAt: new Date().toISOString(),
    claimedUserId: null,
    link: `/users/reported-${id}`,
    description: `Report ${id}`,
    reportedAsSpam: false,
    markedAsSpam: null,
    user: null,
    comment: null,
    post: null,
    reportedUser: null,
    claimedUser: null,
  };
}

type QueueTabFields = 'reports' | 'tags' | 'focusedReportId' | 'focusedTagId';

function createState(state: Omit<InboxState, 'loadedUserIds' | 'loadedPostIds' | QueueTabFields> & Partial<Pick<InboxState, QueueTabFields>>): InboxState {
  return {
    reports: [],
    tags: [],
    focusedReportId: null,
    focusedTagId: null,
    ...state,
    loadedUserIds: [...new Set([...state.users, ...state.undoQueue.map(item => item.user), ...state.history.map(item => item.user)].map(user => user._id))],
    loadedPostIds: [...new Set([...state.posts, ...state.classifiedPosts].map(post => post._id))],
  };
}

describe('Moderation Inbox Reducer', () => {
  describe('CLOSE_DETAIL', () => {
    test('preserves focused user and active tab when exiting detail view via ESC', () => {
      const users = [
        createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' }),
        createMockUser('user2', 'newContent', { oldestPendingContentAt: '2026-01-02T00:00:00.000Z' }),
        createMockUser('user3', 'highContext'),
      ];

      const state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: null,
        openedUserId: 'user2',
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      const newState = inboxStateReducer(state, { type: 'CLOSE_DETAIL' });

      expect(newState.activeTab).toBe('newContent');
      expect(newState.focusedUserId).toBe('user2');
      expect(newState.openedUserId).toBe(null);
    });
  });

  describe('NEXT_USER and PREV_USER', () => {
    test('down arrow cycles through end of list back to start', () => {
      const users = [
        createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' }),
        createMockUser('user2', 'newContent', { oldestPendingContentAt: '2026-01-02T00:00:00.000Z' }),
        createMockUser('user3', 'newContent', { oldestPendingContentAt: '2026-01-03T00:00:00.000Z' }),
      ];

      let state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: 'user3',
        openedUserId: null,
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      // Next from last user should wrap to first
      state = inboxStateReducer(state, { type: 'NEXT_USER' });
      expect(state.focusedUserId).toBe('user1');
    });

    test('up arrow cycles through start of list back to end', () => {
      const users = [
        createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' }),
        createMockUser('user2', 'newContent', { oldestPendingContentAt: '2026-01-02T00:00:00.000Z' }),
        createMockUser('user3', 'newContent', { oldestPendingContentAt: '2026-01-03T00:00:00.000Z' }),
      ];

      let state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: 'user1',
        openedUserId: null,
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      // Prev from first user should wrap to last
      state = inboxStateReducer(state, { type: 'PREV_USER' });
      expect(state.focusedUserId).toBe('user3');
    });
  });

  describe('NEXT_TAB and PREV_TAB', () => {
    test('right arrow cycles through end of tabs back to start', () => {
      const users = [
        createMockUser('user1', 'automod'),
        createMockUser('user2', 'newContent', { oldestPendingContentAt: '2026-01-02T00:00:00.000Z' }),
        createMockUser('user3', 'highContext'),
      ];

      let state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: 'user2',
        openedUserId: null,
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      // Start at newContent (highest priority)
      expect(state.activeTab).toBe('newContent');

      // Navigate through tabs
      state = inboxStateReducer(state, { type: 'NEXT_TAB' });
      expect(state.activeTab).toBe('highContext');

      state = inboxStateReducer(state, { type: 'NEXT_TAB' });
      expect(state.activeTab).toBe('automod');

      state = inboxStateReducer(state, { type: 'NEXT_TAB' });
      expect(state.activeTab).toBe('all');

      // After 'all', posts tab would come but it's empty (count: 0) so it gets skipped
      // Next from 'all' wraps to first non-empty tab
      state = inboxStateReducer(state, { type: 'NEXT_TAB' });
      expect(state.activeTab).toBe('newContent');
    });

    test('left arrow cycles through start of tabs back to end', () => {
      const users = [
        createMockUser('user1', 'automod'),
        createMockUser('user2', 'newContent', { oldestPendingContentAt: '2026-01-02T00:00:00.000Z' }),
        createMockUser('user3', 'highContext'),
      ];

      let state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: 'user2',
        openedUserId: null,
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      // Start at newContent (highest priority)
      expect(state.activeTab).toBe('newContent');

      // Prev from first tab should wrap to last non-empty tab
      // 'posts' is empty (count: 0) so it gets skipped, wrapping to 'all'
      state = inboxStateReducer(state, { type: 'PREV_TAB' });
      expect(state.activeTab).toBe('all');

      // Continue backwards
      state = inboxStateReducer(state, { type: 'PREV_TAB' });
      expect(state.activeTab).toBe('automod');
    });
  });

  describe('REMOVE_USER in inbox view', () => {
    test('removing a user focuses the next user in same group', () => {
      const users = [
        createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' }),
        createMockUser('user2', 'newContent', { oldestPendingContentAt: '2026-01-02T00:00:00.000Z' }),
        createMockUser('user3', 'newContent', { oldestPendingContentAt: '2026-01-03T00:00:00.000Z' }),
      ];

      let state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: 'user2',
        openedUserId: null,
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      state = inboxStateReducer(state, { type: 'REMOVE_USER', userId: 'user2' });

      expect(state.focusedUserId).toBe('user3');
      expect(state.activeTab).toBe('newContent');
      expect(state.openedUserId).toBe(null);
      expect(state.users.length).toBe(2);
    });

    test('removing last user in tab switches to next tab and focuses first user', () => {
      const users = [
        createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' }),
        createMockUser('user2', 'highContext'),
        createMockUser('user3', 'automod'),
      ];

      let state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: 'user1',
        openedUserId: null,
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      state = inboxStateReducer(state, { type: 'REMOVE_USER', userId: 'user1' });

      expect(state.activeTab).toBe('highContext');
      expect(state.focusedUserId).toBe('user2');
      expect(state.openedUserId).toBe(null);
      expect(state.users.length).toBe(2);
    });

    test('removing last user overall shows empty "all" tab', () => {
      const users = [
        createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' }),
      ];

      let state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: 'user1',
        openedUserId: null,
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      state = inboxStateReducer(state, { type: 'REMOVE_USER', userId: 'user1' });

      expect(state.activeTab).toBe('all');
      expect(state.focusedUserId).toBe(null);
      expect(state.openedUserId).toBe(null);
      expect(state.users.length).toBe(0);
    });
  });

  describe('REMOVE_USER in detail view', () => {
    test('removing a user opens next user in same group (stays in detail view)', () => {
      const users = [
        createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' }),
        createMockUser('user2', 'newContent', { oldestPendingContentAt: '2026-01-02T00:00:00.000Z' }),
        createMockUser('user3', 'newContent', { oldestPendingContentAt: '2026-01-03T00:00:00.000Z' }),
      ];

      let state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: null,
        openedUserId: 'user2',
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      state = inboxStateReducer(state, { type: 'REMOVE_USER', userId: 'user2' });

      expect(state.openedUserId).toBe('user3');
      expect(state.activeTab).toBe('newContent');
      expect(state.focusedUserId).toBe(null);
      expect(state.users.length).toBe(2);
    });

    test('removing last user in tab from detail view goes back to inbox view for next tab', () => {
      const users = [
        createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' }),
        createMockUser('user2', 'highContext'),
        createMockUser('user3', 'automod'),
      ];

      let state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: null,
        openedUserId: 'user1',
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      state = inboxStateReducer(state, { type: 'REMOVE_USER', userId: 'user1' });

      // Should go back to inbox view (not detail view) for next tab
      expect(state.activeTab).toBe('highContext');
      expect(state.focusedUserId).toBe('user2');
      expect(state.openedUserId).toBe(null);
      expect(state.users.length).toBe(2);
    });

    test('removing last user in last tab from detail view closes to empty inbox', () => {
      const users = [
        createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' }),
      ];

      let state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: null,
        openedUserId: 'user1',
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      state = inboxStateReducer(state, { type: 'REMOVE_USER', userId: 'user1' });

      expect(state.activeTab).toBe('all');
      expect(state.focusedUserId).toBe(null);
      expect(state.openedUserId).toBe(null);
      expect(state.users.length).toBe(0);
    });
  });

  describe('UNDO_ACTION', () => {
    test('reopens the user detail view when the action was done there', () => {
      const undoneUser = createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' });
      const users = [
        createMockUser('user2', 'newContent', { oldestPendingContentAt: '2026-01-02T00:00:00.000Z' }),
        createMockUser('user3', 'highContext'),
      ];

      const state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'all',
        focusedUserId: null,
        openedUserId: 'user2',
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 3,
        sidebarTab: null,
        undoQueue: [createUndoItem(undoneUser, { sourceTab: 'newContent', wasDetailView: true })],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      const newState = inboxStateReducer(state, { type: 'UNDO_ACTION', userId: 'user1' });

      expect(newState.users.map(u => u._id)).toContain('user1');
      expect(newState.undoQueue.length).toBe(0);
      expect(newState.activeTab).toBe('newContent');
      expect(newState.openedUserId).toBe('user1');
      expect(newState.focusedUserId).toBe('user1');
      expect(newState.focusedContentIndex).toBe(0);
    });

    test('refocuses the user in the inbox when the action was done from the inbox', () => {
      const undoneUser = createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' });
      const users = [
        createMockUser('user2', 'newContent', { oldestPendingContentAt: '2026-01-02T00:00:00.000Z' }),
        createMockUser('user3', 'highContext'),
      ];

      const state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'highContext',
        focusedUserId: null,
        openedUserId: 'user3',
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 1,
        sidebarTab: null,
        undoQueue: [createUndoItem(undoneUser, { sourceTab: 'newContent', wasDetailView: false })],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      const newState = inboxStateReducer(state, { type: 'UNDO_ACTION', userId: 'user1' });

      expect(newState.users.map(u => u._id)).toContain('user1');
      expect(newState.undoQueue.length).toBe(0);
      expect(newState.activeTab).toBe('newContent');
      expect(newState.openedUserId).toBe(null);
      expect(newState.focusedUserId).toBe('user1');
    });

    test('does nothing when the user is not in the undo queue', () => {
      const state: InboxState = createState({
        users: [createMockUser('user2', 'newContent', { oldestPendingContentAt: '2026-01-02T00:00:00.000Z' })],
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: 'user2',
        openedUserId: null,
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      const newState = inboxStateReducer(state, { type: 'UNDO_ACTION', userId: 'user1' });

      expect(newState).toBe(state);
    });
  });

  describe('Edge cases', () => {
    test('tab navigation is blocked when in detail view', () => {
      const users = [
        createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' }),
        createMockUser('user2', 'highContext'),
      ];

      let state: InboxState = createState({
        users,
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: null,
        openedUserId: 'user1',
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });

      // Try to change tabs
      const newState = inboxStateReducer(state, { type: 'NEXT_TAB' });

      // State should be unchanged
      expect(newState).toEqual(state);
    });
  });

  describe('sidebarTab', () => {
    function stateWithSidebarTab(sidebarTab: InboxState['sidebarTab']): InboxState {
      return createState({
        users: [createMockUser('user1', 'newContent', { oldestPendingContentAt: '2026-01-01T00:00:00.000Z' }), createMockUser('user2', 'newContent', { oldestPendingContentAt: '2026-01-02T00:00:00.000Z' })],
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: null,
        openedUserId: 'user1',
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });
    }

    test('User Messages is expanded by default', () => {
      expect(stateWithSidebarTab(DEFAULT_SIDEBAR_TAB).sidebarTab).toBe('userMessages');
    });

    test('SET_SIDEBAR_TAB selects exactly one section', () => {
      const state = inboxStateReducer(stateWithSidebarTab('userMessages'), { type: 'SET_SIDEBAR_TAB', tab: 'moderatorActions' });
      expect(state.sidebarTab).toBe('moderatorActions');
    });

    test.each([
      ['NEXT_CONTENT', { type: 'NEXT_CONTENT', contentLength: 3 }],
      ['PREV_CONTENT', { type: 'PREV_CONTENT', contentLength: 3 }],
      ['NEXT_USER', { type: 'NEXT_USER' }],
      ['OPEN_USER', { type: 'OPEN_USER', userId: 'user2' }],
      ['CLOSE_DETAIL', { type: 'CLOSE_DETAIL' }],
    ] as const)('%s closes the composer and restores User Messages', (_label, action) => {
      const state = inboxStateReducer(stateWithSidebarTab('reject'), action);
      expect(state.sidebarTab).toBe('userMessages');
    });

    test('selecting a content item closes the composer and restores User Messages', () => {
      const state = inboxStateReducer(stateWithSidebarTab('dm'), { type: 'OPEN_CONTENT', contentIndex: 2 });
      expect(state.sidebarTab).toBe('userMessages');
      expect(state.focusedContentIndex).toBe(2);
    });

    test("the row's reject button selects that row and opens the reject composer", () => {
      const state = inboxStateReducer(stateWithSidebarTab(null), { type: 'OPEN_CONTENT', contentIndex: 2, sidebarTab: 'reject' });
      expect(state.sidebarTab).toBe('reject');
      expect(state.focusedContentIndex).toBe(2);
    });

    test('actions taken mid-draft leave the composer open', () => {
      const state = inboxStateReducer(stateWithSidebarTab('reject'), {
        type: 'SET_LLM_CHECK_RUNNING',
        documentId: 'post1',
      });
      expect(state.sidebarTab).toBe('reject');
    });
  });

  describe('Flagged content tab', () => {
    function stateWithReports(reportIds: string[], focusedReportId: string | null): InboxState {
      return createState({
        users: [],
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        reports: reportIds.map(createMockReport),
        activeTab: 'reports',
        focusedUserId: null,
        openedUserId: null,
        focusedPostId: null,
        focusedThreadId: null,
        focusedReportId,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
      });
    }

    test('changing to the tab focuses the first report', () => {
      const state = inboxStateReducer({ ...stateWithReports(['r1', 'r2'], null), activeTab: 'all' }, { type: 'CHANGE_TAB', tab: 'reports' });
      expect(state.activeTab).toBe('reports');
      expect(state.focusedReportId).toBe('r1');
    });

    test('tab navigation stops at the tab when it has reports', () => {
      const state = inboxStateReducer({ ...stateWithReports(['r1'], null), activeTab: 'inbox' }, { type: 'NEXT_TAB' });
      expect(state.activeTab).toBe('reports');
      expect(state.focusedReportId).toBe('r1');
    });

    test('down and up arrows wrap around the list', () => {
      let state = stateWithReports(['r1', 'r2', 'r3'], 'r3');
      state = inboxStateReducer(state, { type: 'NEXT_REPORT' });
      expect(state.focusedReportId).toBe('r1');
      state = inboxStateReducer(state, { type: 'PREV_REPORT' });
      expect(state.focusedReportId).toBe('r3');
    });

    test('removing the focused report focuses the one that took its place', () => {
      const state = inboxStateReducer(stateWithReports(['r1', 'r2', 'r3'], 'r2'), { type: 'REMOVE_REPORT', reportId: 'r2' });
      expect(state.reports.map(r => r._id)).toEqual(['r1', 'r3']);
      expect(state.focusedReportId).toBe('r3');
    });

    test('removing the last report in the list wraps focus to the start', () => {
      const state = inboxStateReducer(stateWithReports(['r1', 'r2', 'r3'], 'r3'), { type: 'REMOVE_REPORT', reportId: 'r3' });
      expect(state.focusedReportId).toBe('r1');
    });

    test('removing a report that is not focused keeps focus where it was', () => {
      const state = inboxStateReducer(stateWithReports(['r1', 'r2', 'r3'], 'r3'), { type: 'REMOVE_REPORT', reportId: 'r1' });
      expect(state.focusedReportId).toBe('r3');
    });

    test('removing the only report leaves nothing focused', () => {
      const state = inboxStateReducer(stateWithReports(['r1'], 'r1'), { type: 'REMOVE_REPORT', reportId: 'r1' });
      expect(state.reports).toEqual([]);
      expect(state.focusedReportId).toBe(null);
    });
  });

  describe('Linked conversations', () => {
    function createMockThread(id: string): TeamInboxThread {
      return {
        conversation: {
          __typename: 'Conversation',
          _id: id,
          awaitingModeratorReply: true,
          moderatorReplyWaitingSince: '2026-01-01T00:00:00.000Z',
          latestActivity: '2026-01-01T00:00:00.000Z',
          participants: [],
        } as unknown as TeamInboxConversation,
        appeal: null,
      };
    }

    const emptyQueue = { users: [], posts: [], classifiedPosts: [], loadedUserIds: [], loadedPostIds: [], unloadedCounts: {} };

    function createInboxState(overrides: Partial<InboxState> = {}): InboxState {
      return createState({
        users: [createMockUser('user1', 'newContent')],
        posts: [],
        classifiedPosts: [],
        curationPosts: [],
        teamInboxThreads: [createMockThread('conversation1'), createMockThread('conversation2')],
        doneTeamInboxThreads: [],
        showDoneTeamInboxThreads: false,
        activeTab: 'newContent',
        focusedUserId: 'user1',
        openedUserId: 'user1',
        focusedPostId: null,
        focusedThreadId: null,
        focusedContentIndex: 0,
        sidebarTab: null,
        undoQueue: [],
        history: [],
        runningLlmCheckId: null,
        unloadedCounts: {},
        ...overrides,
      });
    }

    test('a conversation link opens the inbox tab on that conversation', () => {
      const newState = inboxStateReducer(createInboxState(), { type: 'FOCUS_THREAD', conversationId: 'conversation2', fromUrl: true });

      expect(newState.activeTab).toBe('inbox');
      expect(newState.openedUserId).toBe(null);
      expect(newState.focusedThreadId).toBe('conversation2');
      expect(newState.showDoneTeamInboxThreads).toBe(false);
    });

    test('a link to a conversation that is not open shows the done list', () => {
      const newState = inboxStateReducer(createInboxState(), { type: 'FOCUS_THREAD', conversationId: 'doneConversation', fromUrl: true });

      expect(newState.focusedThreadId).toBe('doneConversation');
      expect(newState.showDoneTeamInboxThreads).toBe(true);
    });

    test('clicking a conversation only changes focus', () => {
      const state = createInboxState({ activeTab: 'inbox', openedUserId: null, focusedThreadId: 'conversation1' });
      const newState = inboxStateReducer(state, { type: 'FOCUS_THREAD', conversationId: 'conversation2' });

      expect(newState).toEqual({ ...state, focusedThreadId: 'conversation2' });
    });

    test('the initial state opens a linked conversation', () => {
      const state = createInitialInboxState({
        queue: emptyQueue,
        curationPosts: [],
        teamInboxThreads: [createMockThread('conversation1'), createMockThread('conversation2')],
        reports: [],
        tags: [],
        initialOpenedUserId: null,
        initialConversationId: 'conversation2',
      });

      expect(state.activeTab).toBe('inbox');
      expect(state.focusedThreadId).toBe('conversation2');
    });

    test('a linked user takes precedence over a linked conversation', () => {
      const state = createInitialInboxState({
        queue: emptyQueue,
        curationPosts: [],
        teamInboxThreads: [createMockThread('conversation1')],
        reports: [],
        tags: [],
        initialOpenedUserId: 'user1',
        initialConversationId: 'conversation1',
      });

      expect(state.activeTab).toBe('all');
      expect(state.openedUserId).toBe('user1');
      expect(state.focusedThreadId).toBe(null);
    });
  });
});
