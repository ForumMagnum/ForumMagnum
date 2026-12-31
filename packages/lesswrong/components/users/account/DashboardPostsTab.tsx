import React, { useMemo } from 'react';
import classNames from 'classnames';
import { useCurrentUser } from '@/components/common/withUser';
import { useLocation } from '@/lib/routeUtil';
import { Link, QueryLink } from '@/lib/reactRouterWrapper';
import { userCanPost } from '@/lib/collections/users/helpers';
import DraftsList from '../../posts/DraftsList';
import PostsList2 from '../../posts/PostsList2';
import SectionButton from '../../common/SectionButton';
import DescriptionIcon from '@/lib/vendor/@material-ui/icons/src/Description';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import DashboardTabSection, { DashboardTabDivider } from './DashboardTabSection';
import PostsListSortDropdown from '../../posts/PostsListSortDropdown';

/** The dashboard offers a deliberately small subset of the post sort orders */
const DASHBOARD_SORT_ORDERS = ['new', 'top', 'old'];

const DashboardPostsTab = ({userId, isOwnAccount}: {userId: string, isOwnAccount: boolean}) => {
  const currentUser = useCurrentUser();
  const { query } = useLocation();

  const sortedByQuery = query.sortedBy;
  const currentPostSortingMode: PostSortingMode = (sortedByQuery === 'top' || sortedByQuery === 'old')
    ? sortedByQuery
    : 'new';
  const includeEvents = query.includeEvents === 'true';

  const postTerms: PostsViewTerms = useMemo(() => ({
    view: 'userPosts',
    userId,
    authorIsUnreviewed: null,
    sortedBy: currentPostSortingMode,
    excludeEvents: !includeEvents,
  }), [userId, currentPostSortingMode, includeEvents]);

  return (
    <AnalyticsContext pageElementContext="dashboardPostsTab">
      {/* Drafts section */}
      <DashboardTabSection label="Drafts" controls={
        isOwnAccount && currentUser && userCanPost(currentUser) && (
          <Link to="/newPost">
            <SectionButton>
              <DescriptionIcon /> New Post
            </SectionButton>
          </Link>
        )
      }>
        <DraftsList
          limit={5}
          userId={userId}
          hideHeaderRow
          showAllDraftsLink={false}
        />
      </DashboardTabSection>

      <DashboardTabDivider />

      {/* Published section */}
      <DashboardTabSection label="Published" controls={
        <div className={classNames(
          "flex items-center gap-3",
          // Drop the dropdown button's trailing padding so the control lines up with
          // the right edge of the post rows below it
          "[&_button]:pr-0",
        )}>
          <QueryLink
            query={{includeEvents: includeEvents ? undefined : 'true'}}
            merge
            scroll={false}
            className={classNames(
              "flex cursor-pointer items-center font-sans text-[13px] transition-[color] duration-120 hover:text-grey-900",
              includeEvents ? "text-grey-900" : "text-grey-500",
            )}
          >
            <Checkbox classes={{root: "py-0 pr-1.5 pl-0"}} checked={includeEvents} />
            Include events
          </QueryLink>
          <PostsListSortDropdown value={currentPostSortingMode} options={DASHBOARD_SORT_ORDERS} />
        </div>
      }>
        <PostsList2
          terms={postTerms}
          hideAuthor
        />
      </DashboardTabSection>
    </AnalyticsContext>
  );
};

export default DashboardPostsTab;
