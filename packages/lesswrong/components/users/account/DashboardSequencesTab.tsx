import React from 'react';
import { Link } from '@/lib/reactRouterWrapper';
import SequencesGridWrapper from '../../sequences/SequencesGridWrapper';
import SectionButton from '../../common/SectionButton';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { DASHBOARD_TAB_SECTION_HEADER_CLASSES, DASHBOARD_TAB_SECTION_LABEL_CLASSES } from './dashboardTabStyles';

const DashboardSequencesTab = ({userId, isOwnAccount}: {userId: string, isOwnAccount: boolean}) => {
  const draftTerms: SequencesViewTerms = {view: 'userProfilePrivate', userId, limit: 9};
  const publishedTerms: SequencesViewTerms = {view: 'userProfile', userId, limit: 9};

  return (
    <AnalyticsContext pageElementContext="dashboardSequencesTab">
      {/* Draft sequences section */}
      <div className="mb-8">
        <div className={DASHBOARD_TAB_SECTION_HEADER_CLASSES}>
          <div className={DASHBOARD_TAB_SECTION_LABEL_CLASSES}>Drafts</div>
          {isOwnAccount && <Link to="/sequencesnew">
            <SectionButton>New Sequence</SectionButton>
          </Link>}
        </div>
        <SequencesGridWrapper
          terms={draftTerms}
          showLoadMore
        />
      </div>

      <div className="my-6 border-t border-grey-alpha/8" />

      {/* Published sequences section */}
      <div className="mb-8">
        <div className={DASHBOARD_TAB_SECTION_HEADER_CLASSES}>
          <div className={DASHBOARD_TAB_SECTION_LABEL_CLASSES}>Published</div>
        </div>
        <SequencesGridWrapper
          terms={publishedTerms}
          showLoadMore
        />
      </div>
    </AnalyticsContext>
  );
};

export default DashboardSequencesTab;
