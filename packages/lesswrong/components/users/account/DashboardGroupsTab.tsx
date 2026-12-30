import React from 'react';
import LocalGroupsList from '../../localGroups/LocalGroupsList';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { DASHBOARD_TAB_SECTION_HEADER_CLASSES, DASHBOARD_TAB_SECTION_LABEL_CLASSES } from './dashboardTabStyles';

const DashboardGroupsTab = ({userId}: {userId: string}) => {
  return (
    <AnalyticsContext pageElementContext="dashboardGroupsTab">
      <div className="mb-8">
        <div className={DASHBOARD_TAB_SECTION_HEADER_CLASSES}>
          <div className={DASHBOARD_TAB_SECTION_LABEL_CLASSES}>Organizer of</div>
        </div>
        <LocalGroupsList
          view="userActiveGroups"
          terms={{userId}}
          limit={300}
          showNoResults={false}
        />
      </div>

      <div className="my-6 border-t border-grey-alpha/8" />

      <div className="mb-8">
        <div className={DASHBOARD_TAB_SECTION_HEADER_CLASSES}>
          <div className={DASHBOARD_TAB_SECTION_LABEL_CLASSES}>Inactive groups</div>
        </div>
        <LocalGroupsList
          view="userInactiveGroups"
          terms={{userId}}
          showNoResults={false}
        />
      </div>
    </AnalyticsContext>
  );
};

export default DashboardGroupsTab;
