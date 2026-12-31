import React, { useMemo } from 'react';
import classNames from 'classnames';
import partition from 'lodash/partition';
import ModerationInboxItem from './ModerationInboxItem';
import ModerationPostItem from './ModerationPostItem';
import CurationPostItem from './CurationPostItem';
import TeamInboxUserItem from './TeamInboxUserItem';
import ModerationReportItem from './ModerationReportItem';
import ModerationTagItem from './ModerationTagItem';
import { groupTeamInboxThreadsByUser, isTeamInboxThreadOpen, type TeamInboxThread, type TeamInboxUser } from './teamInboxThreads';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import Loading from '@/components/vulcan-core/Loading';
import type { TabId } from './groupings';
import { SECTION_TITLE_CLASSES } from './supermodClasses';

// min-h-0 is required for a flex child to shrink below its content height
const SCROLL_CONTAINER_CLASSES = "min-h-0 flex-1 overflow-y-scroll";
const EMPTY_CLASSES = "p-10 text-center text-[16px] text-grey-600";
const INBOX_EMPTY_CLASSES = "px-5 py-6 text-[14px] text-grey-600";

const REVIEW_GROUP_CLASSES: Record<ReviewGroup, string> = {
  newContent: "bg-[linear-gradient(135deg,light-dark(rgba(0,80,0,.20),rgba(0,80,0,.50))_0%,transparent_100%)]",
  highContext: "bg-[linear-gradient(135deg,light-dark(rgba(120,120,0,.20),rgba(120,120,0,.50))_0%,transparent_100%)]",
  maybeSpam: "bg-[linear-gradient(135deg,light-dark(rgba(120,0,120,.20),rgba(120,0,120,.50))_0%,transparent_100%)]",
  automod: "bg-[linear-gradient(135deg,light-dark(rgba(120,120,0,.20),rgba(120,120,0,.50))_0%,transparent_100%)]",
  snoozeExpired: "bg-[linear-gradient(135deg,light-dark(rgba(120,120,0,.20),rgba(120,120,0,.50))_0%,transparent_100%)]",
  unknown: "bg-[linear-gradient(135deg,light-dark(rgba(120,120,120,.20),rgba(120,120,120,.50))_0%,transparent_100%)]",
};

export type GroupEntry = [ReviewGroup, SunshineUsersList[]];

// Only the first page of the queue is loaded, so a tab can run out of loaded items while its count is still non-zero
const UnloadedItemsNotice = ({ unloadedCount, itemName, onLoad, loading }: {
  unloadedCount: number;
  itemName: string;
  onLoad: () => void;
  loading: boolean;
}) => {
  return (
    <div className={EMPTY_CLASSES}>
      <div>{unloadedCount} more queued {itemName}{unloadedCount === 1 ? '' : 's'} not loaded</div>
      <Button className="mt-3" variant="outlined" onClick={onLoad} disabled={loading}>
        {loading ? 'Loading…' : 'Load them'}
      </Button>
    </div>
  );
};

const TeamInboxList = ({
  openThreads,
  doneThreads,
  doneThreadsLoading,
  doneThreadsError,
  hasMoreDoneThreads,
  focusedUserId,
  onOpenUser,
  onToggleShowDoneThreads,
  onLoadMoreDoneThreads,
}: {
  openThreads: TeamInboxThread[];
  /** Null when done conversations aren't shown */
  doneThreads: TeamInboxThread[] | null;
  doneThreadsLoading: boolean;
  doneThreadsError?: string;
  hasMoreDoneThreads: boolean;
  focusedUserId: string | null;
  onOpenUser: (userId: string) => void;
  onToggleShowDoneThreads: () => void;
  onLoadMoreDoneThreads: () => void;
}) => {
  const [openUsers, doneUsers] = partition(
    groupTeamInboxThreadsByUser([...openThreads, ...(doneThreads ?? [])]),
    ({ threads }) => threads.some(isTeamInboxThreadOpen),
  );
  const renderUser = (inboxUser: TeamInboxUser) => (
    <TeamInboxUserItem
      key={inboxUser.user._id}
      inboxUser={inboxUser}
      isFocused={inboxUser.user._id === focusedUserId}
      onOpen={() => onOpenUser(inboxUser.user._id)}
    />
  );
  return <>
    <div className="flex h-9 shrink-0 items-center border-b border-grey-alpha/10 px-5 text-[13px] text-grey-700">
      <label className="flex cursor-pointer items-center gap-1.5">
        <Checkbox
          className="p-0"
          checked={!!doneThreads}
          onChange={onToggleShowDoneThreads}
          disableRipple
        />
        Show done
      </label>
    </div>
    <div className={SCROLL_CONTAINER_CLASSES}>
      {openUsers.length === 0 && <div className={INBOX_EMPTY_CLASSES}>No conversations waiting on moderators</div>}
      {openUsers.map(renderUser)}
      {doneThreads && <>
        <div className={classNames("border-b border-grey-alpha/10 px-5 pt-4 pb-1.5", SECTION_TITLE_CLASSES)}>Done</div>
        {doneUsers.map(renderUser)}
        {doneThreadsLoading && <Loading />}
        {doneThreadsError && <div className={INBOX_EMPTY_CLASSES} role="alert">
          <div>Unable to load done conversations: {doneThreadsError}</div>
          <Button className="mt-3" variant="outlined" onClick={() => window.location.reload()}>Reload</Button>
        </div>}
        {!doneThreadsLoading && !doneThreadsError && hasMoreDoneThreads && <div className="p-4 text-center">
          <Button variant="outlined" onClick={onLoadMoreDoneThreads}>Load more</Button>
        </div>}
      </>}
    </div>
  </>;
};

const ModerationInboxList = ({
  userGroups,
  posts,
  curationPosts,
  teamInboxThreads,
  doneTeamInboxThreads,
  doneTeamInboxThreadsLoading,
  doneTeamInboxThreadsError,
  hasMoreDoneTeamInboxThreads,
  onToggleShowDoneThreads,
  onLoadMoreDoneThreads,
  reports,
  tags,
  focusedUserId,
  focusedPostId,
  focusedReportId,
  focusedTagId,
  onFocusUser,
  onOpenUser,
  onFocusPost,
  onFocusReport,
  onFocusTag,
  activeTab,
  fullscreen,
  unloadedCount,
  onLoadUnloaded,
  loadingUnloaded,
}: {
  userGroups: GroupEntry[];
  posts: SunshinePostsList[];
  curationPosts: SunshineCurationPostsListItem[];
  teamInboxThreads: TeamInboxThread[];
  doneTeamInboxThreads: TeamInboxThread[] | null;
  doneTeamInboxThreadsLoading: boolean;
  doneTeamInboxThreadsError?: string;
  hasMoreDoneTeamInboxThreads: boolean;
  onToggleShowDoneThreads: () => void;
  onLoadMoreDoneThreads: () => void;
  reports: UnclaimedReportsList[];
  tags: SunshineTagFragment[];
  focusedUserId: string | null;
  focusedPostId: string | null;
  focusedReportId: string | null;
  focusedTagId: string | null;
  onFocusUser: (userId: string) => void;
  onOpenUser: (userId: string) => void;
  onFocusPost: (postId: string) => void;
  onFocusReport: (reportId: string) => void;
  onFocusTag: (tagId: string) => void;
  activeTab: TabId;
  fullscreen: boolean;
  unloadedCount: number;
  onLoadUnloaded: () => void;
  loadingUnloaded: boolean;
}) => {
  const userCount = useMemo(() => userGroups.map(([_, users]) => users).flat().length, [userGroups]);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-paper">
      {activeTab === 'inbox' ? (
        <TeamInboxList
          openThreads={teamInboxThreads}
          doneThreads={doneTeamInboxThreads}
          doneThreadsLoading={doneTeamInboxThreadsLoading}
          doneThreadsError={doneTeamInboxThreadsError}
          hasMoreDoneThreads={hasMoreDoneTeamInboxThreads}
          focusedUserId={focusedUserId}
          onOpenUser={onOpenUser}
          onToggleShowDoneThreads={onToggleShowDoneThreads}
          onLoadMoreDoneThreads={onLoadMoreDoneThreads}
        />
      ) : activeTab === 'reports' ? (
        reports.length === 0 ? (
          <div className={EMPTY_CLASSES}>No flagged content to review</div>
        ) : (
          <div className={SCROLL_CONTAINER_CLASSES}>
            {reports.map((report) => (
              <ModerationReportItem
                key={report._id}
                report={report}
                isFocused={report._id === focusedReportId}
                onFocus={() => onFocusReport(report._id)}
              />
            ))}
          </div>
        )
      ) : activeTab === 'tags' ? (
        tags.length === 0 ? (
          <div className={EMPTY_CLASSES}>No wikitags to review</div>
        ) : (
          <div className={SCROLL_CONTAINER_CLASSES}>
            {tags.map((tag) => (
              <ModerationTagItem
                key={tag._id}
                tag={tag}
                isFocused={tag._id === focusedTagId}
                onFocus={() => onFocusTag(tag._id)}
              />
            ))}
          </div>
        )
      ) : activeTab === 'curation' ? (
        curationPosts.length === 0 ? (
          <div className={EMPTY_CLASSES}>No curation candidates</div>
        ) : (
          <div className={SCROLL_CONTAINER_CLASSES}>
            {curationPosts.map((post) => (
              <CurationPostItem
                key={post._id}
                post={post}
                isFocused={post._id === focusedPostId}
                onFocus={() => onFocusPost(post._id)}
              />
            ))}
          </div>
        )
      ) : (activeTab === 'posts' || activeTab === 'classifiedPosts') ? (
        posts.length === 0 ? (
          unloadedCount > 0 ? (
            <UnloadedItemsNotice unloadedCount={unloadedCount} itemName="post" onLoad={onLoadUnloaded} loading={loadingUnloaded} />
          ) : (
            <div className={EMPTY_CLASSES}>
              {activeTab === 'classifiedPosts' ? 'No auto-classified posts to review' : 'No posts to review'}
            </div>
          )
        ) : (
          <div className={SCROLL_CONTAINER_CLASSES}>
            {posts.map((post) => (
              <ModerationPostItem
                key={post._id}
                post={post}
                compact={fullscreen}
                isFocused={post._id === focusedPostId}
                onFocus={() => onFocusPost(post._id)}
              />
            ))}
            {unloadedCount > 0 && <UnloadedItemsNotice unloadedCount={unloadedCount} itemName="post" onLoad={onLoadUnloaded} loading={loadingUnloaded} />}
          </div>
        )
      ) : (
        userCount === 0 ? (
          unloadedCount > 0 ? (
            <UnloadedItemsNotice unloadedCount={unloadedCount} itemName="user" onLoad={onLoadUnloaded} loading={loadingUnloaded} />
          ) : (
            <div className={EMPTY_CLASSES}>
              No users to review
            </div>
          )
        ) : (
          <div className={SCROLL_CONTAINER_CLASSES}>
            {userGroups.map(([group, users]) => {
              const groupStyling = activeTab === 'all' ? REVIEW_GROUP_CLASSES[group] : undefined;
              return <div key={group} className={groupStyling}>
                {users.map((user) => (
                  <ModerationInboxItem
                    key={user._id}
                    user={user}
                    reviewGroup={group}
                    isFocused={user._id === focusedUserId}
                    onOpen={() => onOpenUser(user._id)}
                  />
                ))}
              </div>
            })}
            {unloadedCount > 0 && <UnloadedItemsNotice unloadedCount={unloadedCount} itemName="user" onLoad={onLoadUnloaded} loading={loadingUnloaded} />}
          </div>
        )
      )}
    </div>
  );
};

export default ModerationInboxList;
