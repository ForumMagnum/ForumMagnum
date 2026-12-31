import React from 'react';
import LocalGroupsList from '../../localGroups/LocalGroupsList';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import DashboardTabSection, { DashboardTabDivider } from './DashboardTabSection';

const DashboardGroupsTab = ({userId}: {userId: string}) => {
  return (
    <AnalyticsContext pageElementContext="dashboardGroupsTab">
      <DashboardTabSection label="Organizer of">
        <LocalGroupsList
          view="userActiveGroups"
          terms={{userId}}
          limit={300}
          showNoResults={false}
        />
      </DashboardTabSection>

      <DashboardTabDivider />

      <DashboardTabSection label="Inactive groups">
        <LocalGroupsList
          view="userInactiveGroups"
          terms={{userId}}
          showNoResults={false}
        />
      </DashboardTabSection>
    </AnalyticsContext>
  );
};

export default DashboardGroupsTab;
