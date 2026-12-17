/** @jest-environment jsdom */
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ModerationUserDetailView from '../components/sunshineDashboard/supermod/ModerationUserDetailView';
import CollapsibleSectionHeader from '../components/sunshineDashboard/supermod/CollapsibleSectionHeader';
import type { InboxState } from '../components/sunshineDashboard/supermod/inboxReducer';

// Class names stand in for the styles they would apply
jest.mock('../components/hooks/useStyles', () => ({
  defineStyles: () => ({}),
  useStyles: () => new Proxy({}, { get: (_target, name) => String(name) }),
}));
jest.mock('../components/common/ForumIcon', () => ({ __esModule: true, default: () => null }));
jest.mock('../components/common/FormatDate', () => ({ __esModule: true, default: () => null }));
jest.mock('../components/users/UsersName', () => ({ __esModule: true, default: ({ user }: { user: { displayName: string } }) => <span>{user.displayName}</span> }));
jest.mock('../components/sunshineDashboard/supermod/ModerationContentList', () => ({ __esModule: true, default: () => <div data-testid="contentList" /> }));
jest.mock('../components/sunshineDashboard/supermod/ModerationContentDetail', () => ({ __esModule: true, default: () => <div data-testid="contentDetail" /> }));
jest.mock('../components/sunshineDashboard/supermod/ModerationSidebar', () => ({ __esModule: true, default: () => <div data-testid="sidebar" /> }));
jest.mock('../components/sunshineDashboard/supermod/ModerationUndoHistory', () => ({ __esModule: true, default: () => null }));
jest.mock('../components/sunshineDashboard/supermod/ModerationUserInfoColumn', () => ({ __esModule: true, default: () => <div data-testid="userInfo" /> }));
jest.mock('../components/sunshineDashboard/supermod/ModerationMobileUserActionBar', () => ({ __esModule: true, default: () => null }));
jest.mock('../components/sunshineDashboard/supermod/ConcurrentModeratorChangeIndicator', () => ({ __esModule: true, default: () => null }));
jest.mock('../components/sunshineDashboard/supermod/ReviewTriggerBadge', () => ({ __esModule: true, default: () => null }));
jest.mock('../components/sunshineDashboard/supermod/groupings', () => ({ getDisplayedReasonForGroupAssignment: () => null }));
jest.mock('../components/sunshineDashboard/supermod/helpers', () => ({
  getModerationContentItems: () => [],
  getNextUnapprovedContentIndex: () => null,
  isMapPin: () => false,
}));
jest.mock('../components/sunshineDashboard/supermod/teamInboxThreads', () => ({ getAppealStatusByContentId: () => new Map() }));
// Keeps the real persisted open/closed state; only the divider itself is stubbed
jest.mock('../components/sunshineDashboard/supermod/ModerationPanelDivider', () => {
  const actual: Record<string, unknown> = jest.requireActual('../components/sunshineDashboard/supermod/ModerationPanelDivider');
  return { ...actual, __esModule: true, default: () => <div data-testid="divider" /> };
});

const STORAGE_KEY = 'supermod.panelOpen.userColumn';

function renderDetailView() {
  const user = { _id: 'user1', displayName: 'Some User', karma: 3, createdAt: new Date('2026-01-01') };
  return render(<ModerationUserDetailView
    user={user as unknown as SunshineUsersList}
    posts={[]}
    comments={[]}
    contentLoading={false}
    inboxThreads={[]}
    focusedContentIndex={0}
    runningLlmCheckId={null}
    sidebarTab={null}
    addToUndoQueue={() => {}}
    dispatch={() => {}}
    state={{ undoQueue: [], activeTab: 'inbox' } as unknown as InboxState}
    currentUser={{ _id: 'mod1' } as unknown as UsersCurrent}
  />);
}

const getGrid = () => screen.getByTestId('contentList').parentElement!.parentElement!;

describe('Supermod user detail view', () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollTo = jest.fn();
  });
  afterEach(cleanup);

  it('starts with the user column closed and names the user in the header', () => {
    renderDetailView();
    expect(getGrid().className).toContain('userPanelClosed');
    expect(screen.getByRole('button', { name: /User details/ })).toBeTruthy();
    expect(screen.getByText('Some User')).toBeTruthy();
    // Two dividers remain: content list | content detail | sidebar
    expect(screen.getAllByTestId('divider')).toHaveLength(2);
    // The other three panels are still there
    expect(screen.getByTestId('contentDetail')).toBeTruthy();
    expect(screen.getByTestId('sidebar')).toBeTruthy();
  });

  it('opens the user column on request, and closes it again', () => {
    renderDetailView();
    fireEvent.click(screen.getByRole('button', { name: /User details/ }));
    expect(getGrid().className).not.toContain('userPanelClosed');
    expect(screen.getAllByTestId('divider')).toHaveLength(3);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: /Hide user details/ }));
    expect(getGrid().className).toContain('userPanelClosed');
    expect(screen.getAllByTestId('divider')).toHaveLength(2);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('false');
  });

  it('remembers an opened user column for the next user', () => {
    window.localStorage.setItem(STORAGE_KEY, 'true');
    renderDetailView();
    expect(getGrid().className).not.toContain('userPanelClosed');
    expect(screen.queryByRole('button', { name: /^User details/ })).toBeNull();
  });
});

describe('Supermod collapsible section header', () => {
  afterEach(cleanup);

  it('shows how many items a closed section holds, and toggles', () => {
    const onToggle = jest.fn();
    render(<CollapsibleSectionHeader title="Other conversations" count={3} expanded={false} onToggle={onToggle} />);
    expect(screen.getByText('3')).toBeTruthy();
    const toggle = screen.getByRole('button', { name: 'Open Other conversations' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('shows no count unless given one', () => {
    render(<CollapsibleSectionHeader title="Conversations" expanded onToggle={() => {}} />);
    expect(screen.queryByText('0')).toBeNull();
    expect(screen.getByRole('button', { name: 'Close Conversations' })).toBeTruthy();
  });
});
