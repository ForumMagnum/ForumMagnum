import type { TabId } from './groupings';

/** Which right-panel section is expanded. Null means every section is collapsed. */
export type SidebarTab = 'userMessages' | 'reject' | 'dm' | 'moderatorActions';
export type SelectedSidebarTab = SidebarTab | null;

export function getDefaultSidebarTab(activeTab: TabId): SelectedSidebarTab {
  return activeTab === 'inbox' ? null : 'userMessages';
}
