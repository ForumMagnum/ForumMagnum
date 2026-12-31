import React from 'react';
import classNames from 'classnames';
import type { TabId } from './groupings';
import { getReviewGroupDisplayName } from '@/lib/collections/users/reviewGroups';
import FormatDate from '@/components/common/FormatDate';
import { useCurrentTime } from '@/lib/utils/timeUtil';

export type TabInfo = {
  group: TabId;
  count: number;
};

const ModerationTabs = ({
  tabs,
  activeTab,
  onTabChange,
  lastCuratedDate,
}: {
  tabs: TabInfo[];
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  lastCuratedDate?: string | null;
}) => {
  const now = useCurrentTime();

  const separatorAfter = new Set(['curation', 'all', 'classifiedPosts']);
  const daysSinceLastCuration = lastCuratedDate ? (now.getTime() - new Date(lastCuratedDate).getTime()) / (1000 * 60 * 60 * 24) : null;
  const curationOverdue = daysSinceLastCuration !== null && daysSinceLastCuration > 2.5;

  return (
    <div className="sticky top-0 z-2 flex overflow-x-auto overflow-y-hidden border-b border-grey-alpha/20 bg-paper">
      {tabs.map((tab, index) => {
        const isActive = activeTab === tab.group;
        return <React.Fragment key={tab.group}>
          <div
            className={classNames(
              "shrink-0 cursor-pointer border-b-2 px-2 py-3 text-[14px] font-medium whitespace-nowrap transition-all duration-150",
              isActive ? "border-b-primary-main text-primary-main" : "border-transparent hover:bg-grey-50",
              !isActive && (tab.count ? "text-grey-700 hover:text-grey-900" : "text-grey-400 hover:text-grey-600"),
              index === 0 && "pl-4",
              index === tabs.length - 1 && "pr-4",
            )}
            onClick={() => onTabChange(tab.group)}
          >
            {getReviewGroupDisplayName(tab.group)}
            {tab.group === 'curation'
              ? lastCuratedDate != null && (
                <span className={classNames(
                  "ml-1.5 text-[13px] font-normal",
                  curationOverdue ? "text-error-main" : isActive ? "text-primary-main" : "text-grey-600",
                )}>
                  (<FormatDate date={lastCuratedDate} />)
                </span>
              )
              : tab.count > 0 && (
                <span className={classNames(
                  "ml-1.5 text-[13px] font-normal",
                  isActive ? "text-primary-main" : "text-grey-600",
                )}>
                  ({tab.count})
                </span>
              )
            }
          </div>
          {separatorAfter.has(tab.group) && <div className="mx-4 my-3 w-px shrink-0 self-stretch bg-grey-alpha/20" />}
        </React.Fragment>;
      })}
    </div>
  );
};

export default ModerationTabs;
