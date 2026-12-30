"use client";
import { useForumType } from '@/components/hooks/useForumType';

import React, { useCallback, useEffect, useState } from 'react';
import { userCanEditUser, userCanSeeAdminSettingsTab, userGetProfileUrl } from '@/lib/collections/users/helpers';
import { useCurrentUser } from '@/components/common/withUser';
import { hasAccountDeletionFlow } from '@/lib/betas';
import { useLocation, useNavigate } from '@/lib/routeUtil';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import { Link } from '@/lib/reactRouterWrapper';
import UsersEditForm, { getSettingsTabForField } from './UsersEditForm';
import UsersAccountManagement from './UsersAccountManagement';
import ErrorAccessDenied from '../../common/ErrorAccessDenied';
import Error404 from '../../common/Error404';
import Loading from '../../vulcan-core/Loading';
import DashboardSidebar, { DASHBOARD_TAB_IDS, type DashboardTabId } from './DashboardSidebar';
import type { SettingsTabId } from './settingsTabTypes';
import DashboardPostsTab from './DashboardPostsTab';
import DashboardCommentsTab from './DashboardCommentsTab';
import DashboardSequencesTab from './DashboardSequencesTab';
import DashboardWikiEditsTab from './DashboardWikiEditsTab';
import DashboardSubscriptionsTab from './DashboardSubscriptionsTab';
import DashboardGroupsTab from './DashboardGroupsTab';
import { hasEventsSetting } from '@/lib/instanceSettings';
import classNames from 'classnames';

const TargetUserBySlugQuery = gql(`
  query UsersAccountTargetUser($slug: String!) {
    GetUserBySlug(slug: $slug) {
      ...UsersMinimumInfo
    }
  }
`);

const SETTINGS_TAB_PREFIX = 'settings-';

/** Legacy tab IDs from the old /account page that map to new dashboard tab IDs */
const LEGACY_TAB_MAP: Record<string, DashboardTabId> = {
  account: 'settings-account',
  profile: 'settings-profile',
  preferences: 'settings-preferences',
  notifications: 'settings-notifications',
  moderation: 'settings-moderation',
  admin: 'settings-admin',
};

interface DashboardTabVisibility {
  showAdminTab: boolean;
  showGroupsTab: boolean;
}

function isTabVisible(tab: DashboardTabId, {showAdminTab, showGroupsTab}: DashboardTabVisibility): boolean {
  if (tab === 'settings-admin') return showAdminTab;
  if (tab === 'groups') return showGroupsTab;
  return true;
}

function parseDashboardTab(
  query: Record<string, string>,
  defaultTab: DashboardTabId,
  visibility: DashboardTabVisibility,
): DashboardTabId {
  const raw = query?.tab;
  if (!raw) return defaultTab;

  // Handle legacy settings tab IDs (from old /account?tab=account links)
  const tab = LEGACY_TAB_MAP[raw] ?? raw;

  if (DASHBOARD_TAB_IDS.has(tab) && isTabVisible(tab, visibility)) return tab;

  return defaultTab;
}

function isSettingsTab(tab: DashboardTabId): boolean {
  return tab.startsWith(SETTINGS_TAB_PREFIX);
}

function getSettingsSubTab(tab: DashboardTabId): SettingsTabId {
  return tab.slice(SETTINGS_TAB_PREFIX.length) as SettingsTabId;
}

const UsersAccount = ({slug}: {slug: string | null}) => {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();
  const { query } = useLocation();
  const navigate = useNavigate();

  const setActiveTab = useCallback((tab: DashboardTabId) => {
    navigate({
      search: `?tab=${tab}`,
    }, { replace: true });
  }, [navigate]);

  // A slug in the URL that matches one of the current user's old slugs is
  // still their own account: changing displayName changes the slug, and
  // the page they were on when they did it has the old slug in its URL.
  const isOwnAccount = slug === null
    || slug === currentUser?.slug
    || !!(slug && currentUser?.oldSlugs?.includes(slug));
  const targetSlug = isOwnAccount ? currentUser?.slug : slug;
  const hasEditAccess = !!currentUser && !!targetSlug && (isOwnAccount || userCanEditUser(currentUser, {slug: targetSlug}));

  // Own-account settings live at the slug-free /account route. Replace a
  // slug-based URL for the current user with that, preserving query and hash.
  useEffect(() => {
    if (slug !== null && isOwnAccount) {
      navigate({ pathname: '/account' }, { replace: true });
    }
  }, [slug, isOwnAccount, navigate]);

  const { data: targetUserData, loading: loadingTargetUser } = useQuery(TargetUserBySlugQuery, {
    variables: { slug: targetSlug ?? '' },
    skip: isOwnAccount || !hasEditAccess,
  });

  // Once the user has visited a settings tab, keep the settings form mounted
  // (hidden) when they switch to a content tab, so unsaved edits aren't lost.
  const [settingsFormMounted, setSettingsFormMounted] = useState(false);
  const [lastSettingsTab, setLastSettingsTab] = useState<SettingsTabId>('account');

  if (!hasEditAccess || !currentUser || !targetSlug) {
    return <ErrorAccessDenied />;
  }

  const defaultTab: DashboardTabId = isOwnAccount ? 'posts' : 'settings-account';

  const visibility: DashboardTabVisibility = {
    showAdminTab: userCanSeeAdminSettingsTab(currentUser),
    showGroupsTab: hasEventsSetting.get(forumType),
  };

  // Handle highlightField: if present, navigate to the correct settings tab
  const highlightedField = query?.highlightField ?? null;
  const highlightSettingsTab = getSettingsTabForField(highlightedField);
  const highlightTab: DashboardTabId | null = highlightSettingsTab
    ? `settings-${highlightSettingsTab}` as DashboardTabId
    : null;
  const activeTab: DashboardTabId = highlightTab && isTabVisible(highlightTab, visibility)
    ? highlightTab
    : parseDashboardTab(query, defaultTab, visibility);

  const onSettingsTab = isSettingsTab(activeTab);
  if (onSettingsTab && !settingsFormMounted) {
    setSettingsFormMounted(true);
  }
  const activeSettingsTab = onSettingsTab ? getSettingsSubTab(activeTab) : lastSettingsTab;
  if (onSettingsTab && activeSettingsTab !== lastSettingsTab) {
    setLastSettingsTab(activeSettingsTab);
  }

  const targetUser = isOwnAccount ? currentUser : targetUserData?.GetUserBySlug;

  if (!isOwnAccount && loadingTargetUser) {
    return <Loading />;
  }
  if (!targetUser) {
    return <Error404 />;
  }

  const accountManagement = hasAccountDeletionFlow()
    ? <UsersAccountManagement terms={{slug: targetSlug}} />
    : null;

  return (
    <div className="mx-auto mt-auto mb-[100px] w-[90%] max-w-[960px] max-sm:w-full max-sm:px-4">
      <div className="pt-12 pb-8 max-sm:pt-7 max-sm:pb-5">
        <h1 className="m-0 font-header text-[28px] font-normal -tracking-[0.01em] text-grey-900">
          {isOwnAccount ? 'Dashboard' : `${targetUser.displayName} — Account Settings`}
        </h1>
        <div className="mt-1.5 text-[14px] text-grey-500">
          {isOwnAccount
            ? 'Manage your content, subscriptions, and account settings'
            : 'Manage account, profile, and preferences'
          }
          {' · '}
          <Link to={userGetProfileUrl(targetUser)} className="font-medium text-primary-main">
            View {isOwnAccount ? 'your ' : ''}public profile
          </Link>
        </div>
      </div>

      <div className="flex gap-10 max-sm:flex-col max-sm:gap-4">
        <DashboardSidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          showAdminTab={visibility.showAdminTab}
          showGroupsTab={visibility.showGroupsTab}
        />

        <div className="min-w-0 grow pb-6">
          {activeTab === 'posts' && (
            <DashboardPostsTab userId={targetUser._id} isOwnAccount={isOwnAccount} />
          )}
          {activeTab === 'comments' && (
            <DashboardCommentsTab userId={targetUser._id} />
          )}
          {activeTab === 'sequences' && (
            <DashboardSequencesTab userId={targetUser._id} isOwnAccount={isOwnAccount} />
          )}
          {activeTab === 'wikiEdits' && (
            <DashboardWikiEditsTab userId={targetUser._id} />
          )}
          {activeTab === 'subscriptions' && (
            <DashboardSubscriptionsTab userId={targetUser._id} isOwnAccount={isOwnAccount} />
          )}
          {activeTab === 'groups' && (
            <DashboardGroupsTab userId={targetUser._id} />
          )}
          {settingsFormMounted && (
            <div className={classNames(!onSettingsTab && "hidden")}>
              <UsersEditForm
                terms={{slug: targetSlug}}
                accountManagement={accountManagement}
                activeSettingsTab={activeSettingsTab}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UsersAccount;
