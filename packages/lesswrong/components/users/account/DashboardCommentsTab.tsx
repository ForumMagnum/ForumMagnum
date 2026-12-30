import React, { useState } from 'react';
import classNames from 'classnames';
import CommentsDraftList from '../../comments/CommentsDraftList';
import RecentComments from '../../comments/RecentComments';
import { useLocation } from '@/lib/routeUtil';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { DASHBOARD_TAB_SECTION_HEADER_CLASSES, DASHBOARD_TAB_SECTION_LABEL_CLASSES } from './dashboardTabStyles';
import PostsListSortDropdown from '../../posts/PostsListSortDropdown';

/** The dashboard offers a deliberately small subset of the comment sort orders */
const DASHBOARD_SORT_ORDERS = ['new', 'top', 'old'];

type CommentFilter = 'all' | 'quickTakes' | 'regular';

function getCommentSelector(userId: string, filter: CommentFilter, sortBy: string): CommentSelector {
  const base = {
    authorIsUnreviewed: null,
    includeRejected: true,
    userId,
    sortBy,
  };

  switch (filter) {
    case 'quickTakes':
      return { profileComments: { ...base, shortform: true } };
    case 'regular':
      return { profileComments: { ...base, shortform: false } };
    case 'all':
    default:
      return { profileComments: base };
  }
}

const DashboardCommentsTab = ({userId}: {userId: string}) => {
  const [filter, setFilter] = useState<CommentFilter>('all');
  const { query } = useLocation();
  const sortByQuery = query.commentsSortBy;
  const sortBy = (sortByQuery === 'top' || sortByQuery === 'old') ? sortByQuery : 'new';

  return (
    <AnalyticsContext pageElementContext="dashboardCommentsTab">
      {/* Draft comments section */}
      <div className="mb-8">
        <div className={DASHBOARD_TAB_SECTION_HEADER_CLASSES}>
          <div className={DASHBOARD_TAB_SECTION_LABEL_CLASSES}>Drafts</div>
        </div>
        <CommentsDraftList
          userId={userId}
          initialLimit={10}
          silentIfEmpty
        />
      </div>

      <div className="my-6 border-t border-grey-alpha/8" />

      {/* Published comments section */}
      <div className="mb-8">
        <div className={DASHBOARD_TAB_SECTION_HEADER_CLASSES}>
          <div className={DASHBOARD_TAB_SECTION_LABEL_CLASSES}>Published</div>
        </div>
        <div className="mb-3 flex items-center gap-3">
          {(['all', 'quickTakes', 'regular'] as const).map((f) => (
            <button
              key={f}
              type="button"
              className={classNames(
                "cursor-pointer border-none bg-transparent px-0 py-1 font-sans text-[13px] transition-[color] duration-120 hover:text-grey-900",
                filter === f ? "font-semibold text-grey-900" : "text-grey-500",
              )}
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'All' : f === 'quickTakes' ? 'Quick Takes' : 'Comments'}
            </button>
          ))}
          <div className={classNames(
            "ml-auto [&_button]:pr-0",
            // RecentComments indents its list 32px from the right, so match that (and drop
            // the dropdown button's own trailing padding) to line the control up with the cards
            "mr-8",
          )}>
            <PostsListSortDropdown
              value={sortBy}
              options={DASHBOARD_SORT_ORDERS}
              sortingParam="commentsSortBy"
            />
          </div>
        </div>
        <RecentComments
          selector={getCommentSelector(userId, filter, sortBy)}
          limit={10}
        />
      </div>
    </AnalyticsContext>
  );
};

export default DashboardCommentsTab;
