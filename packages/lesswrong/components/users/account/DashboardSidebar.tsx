import React from 'react';
import classNames from 'classnames';
import { TupleSet, UnionOf } from '@/lib/utils/typeGuardUtils';

/**
 * All possible dashboard tab IDs. Grouped into sections:
 * - Content: posts, comments, sequences, wikiEdits
 * - Subscriptions: subscriptions
 * - Groups: groups
 * - Settings: settings-account, settings-profile, settings-preferences,
 *   settings-notifications, settings-moderation, settings-admin
 */
export const DASHBOARD_TAB_IDS = new TupleSet([
  'posts',
  'comments',
  'sequences',
  'wikiEdits',
  'subscriptions',
  'groups',
  'settings-account',
  'settings-profile',
  'settings-preferences',
  'settings-notifications',
  'settings-moderation',
  'settings-admin',
] as const);

export type DashboardTabId = UnionOf<typeof DASHBOARD_TAB_IDS>;

interface DashboardTab {
  id: DashboardTabId;
  label: string;
}

interface DashboardTabGroup {
  label: string;
  tabs: DashboardTab[];
}

type DashboardSidebarEntry = DashboardTab | DashboardTabGroup;

function isGroup(entry: DashboardSidebarEntry): entry is DashboardTabGroup {
  return 'tabs' in entry;
}

function getSidebarEntries({showAdminTab, showGroupsTab}: {
  showAdminTab: boolean;
  showGroupsTab: boolean;
}): DashboardSidebarEntry[] {
  const settingsTabs: DashboardTab[] = [
    { id: 'settings-account', label: 'Account' },
    { id: 'settings-profile', label: 'Profile' },
    { id: 'settings-preferences', label: 'Preferences' },
    { id: 'settings-notifications', label: 'Notifications' },
    { id: 'settings-moderation', label: 'Moderation' },
    ...(showAdminTab ? [{ id: 'settings-admin' as const, label: 'Admin' }] : []),
  ];

  return [
    {
      label: 'Content',
      tabs: [
        { id: 'posts', label: 'Posts' },
        { id: 'comments', label: 'Comments' },
        { id: 'sequences', label: 'Sequences' },
        { id: 'wikiEdits', label: 'Wiki Edits' },
      ],
    },
    { id: 'subscriptions', label: 'Subscriptions' },
    ...(showGroupsTab ? [{ id: 'groups' as const, label: 'Groups' }] : []),
    {
      label: 'Settings',
      tabs: settingsTabs,
    },
  ];
}

const ACTIVE_TAB_CLASSES = "bg-grey-alpha/6 font-semibold text-grey-1000 max-sm:border-b-primary-main max-sm:bg-transparent";

const DashboardSidebar = ({activeTab, onTabChange, showAdminTab, showGroupsTab}: {
  activeTab: DashboardTabId;
  onTabChange: (tab: DashboardTabId) => void;
  showAdminTab: boolean;
  showGroupsTab: boolean;
}) => {
  const entries = getSidebarEntries({ showAdminTab, showGroupsTab });

  return (
    <nav className="sticky top-20 w-[180px] shrink-0 self-start max-sm:tw-static max-sm:mb-2 max-sm:w-full max-sm:border-b max-sm:border-grey-alpha/8">
      <div className="flex flex-col gap-px max-sm:flex-row max-sm:gap-0 max-sm:overflow-x-auto max-sm:pb-0">
        {entries.map((entry) => {
          if (isGroup(entry)) {
            return <React.Fragment key={entry.label}>
              <div className="px-3 pt-4 pb-1 text-[11px] font-semibold tracking-[0.05em] text-grey-500 uppercase select-none first:pt-0 max-sm:hidden">{entry.label}</div>
              {entry.tabs.map(tab => (
                <div
                  key={tab.id}
                  className={classNames(
                    "cursor-pointer rounded-[6px] px-3 py-2 pl-6 text-[14px] transition-[color,background-color] duration-120 select-none hover:bg-grey-alpha/5 hover:text-grey-900 max-sm:rounded-none max-sm:border-b-2 max-sm:py-2.5 max-sm:pr-4 max-sm:pl-4 max-sm:whitespace-nowrap",
                    activeTab === tab.id ? ACTIVE_TAB_CLASSES : "text-grey-600 max-sm:border-transparent",
                  )}
                  onClick={() => onTabChange(tab.id)}
                >
                  {tab.label}
                </div>
              ))}
            </React.Fragment>;
          }
          return (
            <div
              key={entry.id}
              className={classNames(
                "cursor-pointer rounded-[6px] px-3 py-2 text-[14px] transition-[color,background-color] duration-120 select-none hover:bg-grey-alpha/5 hover:text-grey-900 max-sm:rounded-none max-sm:border-b-2 max-sm:px-4 max-sm:py-2.5 max-sm:whitespace-nowrap",
                activeTab === entry.id ? ACTIVE_TAB_CLASSES : "text-grey-600 max-sm:border-transparent",
              )}
              onClick={() => onTabChange(entry.id)}
            >
              {entry.label}
            </div>
          );
        })}
      </div>
    </nav>
  );
};

export default DashboardSidebar;
