import React from 'react';
import { RankedItemMetadata, FeedItemSourceType, FeedCommentMetaInfo, FeedPostMetaInfo } from '../ultraFeed/ultraFeedTypes';
import LWTooltip from '../common/LWTooltip';
import { MenuItem } from '../common/Menus';
import ListItemIcon from '@/lib/vendor/@material-ui/core/src/ListItemIcon';
import ForumIcon from '../common/ForumIcon';
import { PostScoreBreakdownContent, ThreadScoreBreakdownContent } from '../ultraFeed/ScoreBreakdownContent';
import { useCurrentUser } from '../common/withUser';
import { userIsAdmin } from '@/lib/vulcan-users/permissions';

const ScoreBreakdownDropdownItem = ({
  metadata,
  sources,
  commentMetaInfo,
  postMetaInfo,
}: {
  metadata: RankedItemMetadata;
  sources?: FeedItemSourceType[];
  commentMetaInfo?: FeedCommentMetaInfo;
  postMetaInfo?: FeedPostMetaInfo;
}) => {
  const currentUser = useCurrentUser();

  if (!userIsAdmin(currentUser)) {
    return null;
  }

  let tooltipContent: React.ReactNode;
  if (metadata.rankedItemType === 'commentThread') {
    tooltipContent = <ThreadScoreBreakdownContent breakdown={metadata.scoreBreakdown} sources={sources} metaInfo={commentMetaInfo} />;
  } else {
    tooltipContent = <PostScoreBreakdownContent breakdown={metadata.scoreBreakdown} sources={sources} metaInfo={postMetaInfo} />;
  }

  return (
    <LWTooltip title={tooltipContent} placement="auto" popperClassName="rounded-sm bg-paper shadow-lw-card" clickable className="block! max-md:hidden!">
      <MenuItem>
        <ListItemIcon>
          <ForumIcon icon="Insights" />
        </ListItemIcon>
        <span className="grow overflow-x-clip text-ellipsis">Why am I seeing this?</span>
      </MenuItem>
    </LWTooltip>
  );
};

export default ScoreBreakdownDropdownItem;

