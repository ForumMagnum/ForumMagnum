import React from 'react';
import { Link } from '@/lib/reactRouterWrapper';
import SequencesGridWrapper from '../../sequences/SequencesGridWrapper';
import SectionButton from '../../common/SectionButton';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import DashboardTabSection, { DashboardTabDivider } from './DashboardTabSection';

const DashboardSequencesTab = ({userId, isOwnAccount}: {userId: string, isOwnAccount: boolean}) => {
  const draftTerms: SequencesViewTerms = {view: 'userProfilePrivate', userId, limit: 9};
  const publishedTerms: SequencesViewTerms = {view: 'userProfile', userId, limit: 9};

  return (
    <AnalyticsContext pageElementContext="dashboardSequencesTab">
      {/* Draft sequences section */}
      <DashboardTabSection label="Drafts" controls={
        isOwnAccount && <Link to="/sequencesnew">
          <SectionButton>New Sequence</SectionButton>
        </Link>
      }>
        <SequencesGridWrapper
          terms={draftTerms}
          showLoadMore
        />
      </DashboardTabSection>

      <DashboardTabDivider />

      {/* Published sequences section */}
      <DashboardTabSection label="Published">
        <SequencesGridWrapper
          terms={publishedTerms}
          showLoadMore
        />
      </DashboardTabSection>
    </AnalyticsContext>
  );
};

export default DashboardSequencesTab;
