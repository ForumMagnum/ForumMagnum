import React from 'react';
import DescriptionIcon from '@/lib/vendor/@material-ui/icons/src/Description'
import MessageIcon from '@/lib/vendor/@material-ui/icons/src/Message'
import PostKarmaWithPreview from '../PostKarmaWithPreview';
import CommentKarmaWithPreview from '../CommentKarmaWithPreview';
import { maybeDate } from '@/lib/utils/dateUtils';
import LWTooltip from '@/components/common/LWTooltip';

function getAverageBaseScore(contentItems: Array<SunshinePostsList | CommentsListWithParentMetadata>) {
  const average = contentItems.reduce((sum, item) => (item.baseScore ?? 0) + sum, 0) / contentItems.length;
  return average.toFixed(1);
}

function sortContentByPostedAt<T extends { postedAt: string }>(contentItems: Array<T>) {
  return contentItems.sort((a, b) => (maybeDate(a.postedAt).getTime() ?? 0) - (maybeDate(b.postedAt).getTime() ?? 0));
}

interface ContentSummaryRowBaseProps {
  user: SunshineUsersList;
}

type ContentSummaryRowProps = ContentSummaryRowBaseProps & (
  | { type: 'posts', items: SunshinePostsList[] }
  | { type: 'comments', items: CommentsListWithParentMetadata[] }
);

const ContentSummaryRow = ({ user, type, items }: ContentSummaryRowProps) => {
  const maxContentCountField = type === 'posts' ? 'maxPostCount' : 'maxCommentCount';
  const contentCountField = type === 'posts' ? 'postCount' : 'commentCount';
  const tooltipTitle = type === 'posts' ? 'Post count' : 'Comment count';
  const ContentIconComponent = type === 'posts' ? DescriptionIcon : MessageIcon;

  let contentCount = user[contentCountField] ?? 0;
  if (type === 'posts' && user.shortformFeedId) {
    contentCount -= 1;
  }

  let maxContentCount = user[maxContentCountField] ?? 0;
  if (type === 'posts' && user.shortformFeedId) {
    maxContentCount -= 1;
  }

  const hiddenContentCount = maxContentCount - contentCount;
  const averageContentKarma = items.length > 0 ? getAverageBaseScore(items) : null;

  return (
    <div className="flex flex-wrap items-center">
      <LWTooltip title={tooltipTitle}>
        <span>
          {contentCount}
          <ContentIconComponent className="relative top-[3px] mr-1 h-[13px] text-grey-500" />
        </span>
      </LWTooltip>
      {type === 'posts' ? (
        sortContentByPostedAt(items).map(content => (
          <PostKarmaWithPreview 
            key={content._id} 
            post={content} 
            reviewedAt={maybeDate(user.reviewedAt) ?? undefined} 
            displayTitle={false}
          />
        ))
      ) : (
        sortContentByPostedAt(items).map(content => (
          <CommentKarmaWithPreview 
            key={content._id} 
            comment={content} 
            reviewedAt={maybeDate(user.reviewedAt) ?? undefined} 
            displayTitle={false}
          />
        ))
      )}
      {hiddenContentCount > 0 && (
        <span className="ml-1 text-[13px] text-grey-500">
          ({hiddenContentCount} drafted or rejected)
        </span>
      )}
      {averageContentKarma && (
        <LWTooltip title="average karma">
          <span className="ml-[7px] text-[13px] text-grey-500">
            {averageContentKarma}
          </span>
        </LWTooltip>
      )}
    </div>
  );
};

interface ContentSummaryProps {
  user: SunshineUsersList;
  posts: SunshinePostsList[];
  comments: CommentsListWithParentMetadata[];
}

const ContentSummary = ({ user, posts, comments }: ContentSummaryProps) => {
  return (
    <div className="ml-1 flex flex-col gap-2 text-[13px]">
      <ContentSummaryRow user={user} type="posts" items={posts} />
      <ContentSummaryRow user={user} type="comments" items={comments} />
    </div>
  );
};

export default ContentSummary;

