import React from 'react';
import TagEditsByUser from '../../tagging/TagEditsByUser';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import DashboardTabSection from './DashboardTabSection';

const DashboardWikiEditsTab = ({userId}: {userId: string}) => {
  return (
    <AnalyticsContext pageElementContext="dashboardWikiEditsTab">
      <DashboardTabSection label="Wiki Edits">
        <TagEditsByUser userId={userId} limit={20} />
      </DashboardTabSection>
    </AnalyticsContext>
  );
};

export default DashboardWikiEditsTab;
