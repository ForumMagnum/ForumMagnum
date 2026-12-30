import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';
import FormatDate from '@/components/common/FormatDate';
import { htmlToTextDefault } from '@/lib/htmlToText';
import LLMScoreBadge from './LLMScoreBadge';
import ConcurrentModeratorChangeIndicator from './ConcurrentModeratorChangeIndicator';

const styles = defineStyles('ModerationPostItem', (theme: ThemeType) => ({
  root: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 20px',
    borderBottom: theme.palette.border.faint,
    cursor: 'pointer',
    transition: 'background-color 0.1s ease',
    '&:hover': {
      backgroundColor: theme.palette.grey[50],
    },
    overflow: 'hidden',
    minWidth: 0,
    '@container classifiedQueue (width > 0px)': {
      padding: '8px 12px',
      '&$focused': { paddingLeft: 9 },
      '& .ModerationPostItem-displayName': { width: '19cqw', minWidth: 0, maxWidth: 90, marginRight: 6 },
      '& .ModerationPostItem-karma': { minWidth: 24, marginRight: 6 },
      '& .ModerationPostItem-postedAt': { width: 28, marginRight: 6, whiteSpace: 'nowrap' },
      '& .ModerationPostItem-contentInfo': { marginRight: 6 },
      '& .LLMScoreBadge-badge': { fontVariantNumeric: 'tabular-nums' },
    },
  },
  focused: {
    borderLeft: `3px solid ${theme.palette.primary.main}`,
    paddingLeft: 17, // 20 - 3 to account for border
    backgroundColor: theme.palette.grey[100],
  },
}));

const ModerationPostItem = ({
  post,
  isFocused,
  onFocus,
}: {
  post: SunshinePostsList;
  isFocused: boolean;
  onFocus: () => void;
}) => {
  const classes = useStyles(styles);

  const karma = post.baseScore;
  const karmaClass = karma < 0 ? "text-error-main" : karma < 10 ? "text-grey-600" : "text-primary-main";

  const contentPreview = htmlToTextDefault(post.contents?.html ?? '');

  return (
    <div
      className={classNames(classes.root, {
        [classes.focused]: isFocused,
      })}
      onClick={onFocus}
    >
      <div className="ModerationPostItem-displayName mr-3 w-[120px] max-w-[120px] min-w-[100px] shrink-0 truncate text-[15px] font-medium text-grey-900">
        {post.user?.displayName ?? 'Unknown'}
      </div>
      <div className={classNames("ModerationPostItem-karma mr-2 min-w-7 shrink-0 text-right text-[13px]", karmaClass)}>
        {karma}
      </div>
      <div className="ModerationPostItem-postedAt mr-3 w-6 shrink-0 text-[13px] text-grey-600">
        <FormatDate date={post.postedAt} />
      </div>
      <div className="ModerationPostItem-contentInfo mr-3 min-w-0 flex-1 overflow-hidden">
        <div className="mb-1 truncate text-[14px] font-medium text-grey-900">
          {post.draft ? `[Draft] ${post.title}` : post.title}
        </div>
        {contentPreview && (
          <div className="truncate text-[13px] text-grey-600">
            {contentPreview}
          </div>
        )}
      </div>
      <ConcurrentModeratorChangeIndicator documentId={post._id} variant="badge" />
      <LLMScoreBadge
        documentId={post._id}
        automatedContentEvaluations={post.automatedContentEvaluations}
        contentHtml={post.contents?.html ?? ''}
        contentType="Post"
        stopPropagation
      />
    </div>
  );
};

export default ModerationPostItem;
