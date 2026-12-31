import React from 'react';
import classNames from 'classnames';
import FormatDate from '@/components/common/FormatDate';
import { htmlToTextDefault } from '@/lib/htmlToText';
import LLMScoreBadge from './LLMScoreBadge';
import ConcurrentModeratorChangeIndicator from './ConcurrentModeratorChangeIndicator';
import { FOCUSED_LIST_ITEM_CLASSES, getKarmaColorClass, LIST_ITEM_CLASSES } from './supermodClasses';

const ModerationPostItem = ({
  post,
  compact,
  isFocused,
  onFocus,
}: {
  post: SunshinePostsList;
  /** Fits the narrower list beside a post in fullscreen. The list has to be a size container. */
  compact: boolean;
  isFocused: boolean;
  onFocus: () => void;
}) => {
  const karma = post.baseScore;

  const contentPreview = htmlToTextDefault(post.contents?.html ?? '');

  return (
    <div
      className={classNames(
        LIST_ITEM_CLASSES,
        isFocused && FOCUSED_LIST_ITEM_CLASSES,
        compact && "px-3! py-2!",
        compact && isFocused && "pl-[9px]!",
      )}
      onClick={onFocus}
    >
      <div className={classNames(
        "shrink-0 truncate text-[15px] font-medium text-grey-900",
        compact ? "mr-1.5 w-[19cqw] max-w-[90px] min-w-0" : "mr-3 w-[120px] max-w-[120px] min-w-[100px]",
      )}>
        {post.user?.displayName ?? 'Unknown'}
      </div>
      <div className={classNames("shrink-0 text-right text-[13px]", compact ? "mr-1.5 min-w-6" : "mr-2 min-w-7", getKarmaColorClass(karma))}>
        {karma}
      </div>
      <div className={classNames("shrink-0 text-[13px] text-grey-600", compact ? "mr-1.5 w-7 whitespace-nowrap" : "mr-3 w-6")}>
        <FormatDate date={post.postedAt} />
      </div>
      <div className={classNames("min-w-0 flex-1 overflow-hidden", compact ? "mr-1.5" : "mr-3")}>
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
        className={compact ? "tabular-nums" : undefined}
      />
    </div>
  );
};

export default ModerationPostItem;
