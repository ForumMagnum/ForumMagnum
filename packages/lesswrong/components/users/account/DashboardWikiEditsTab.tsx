import React from 'react';
import TagEditsByUser from '../../tagging/TagEditsByUser';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { DASHBOARD_TAB_SECTION_HEADER_CLASSES, DASHBOARD_TAB_SECTION_LABEL_CLASSES } from './dashboardTabStyles';

const DashboardWikiEditsTab = ({userId}: {userId: string}) => {
  return (
    <AnalyticsContext pageElementContext="dashboardWikiEditsTab">
      <div className="mb-8">
        <div className={DASHBOARD_TAB_SECTION_HEADER_CLASSES}>
          <div className={DASHBOARD_TAB_SECTION_LABEL_CLASSES}>Wiki Edits</div>
        </div>
        <TagEditsByUser userId={userId} limit={20} />
      </div>
    </AnalyticsContext>
  );
};

export default DashboardWikiEditsTab;
