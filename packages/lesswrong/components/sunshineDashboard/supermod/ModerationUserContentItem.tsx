import React, { useCallback, useMemo } from 'react';
import classNames from 'classnames';
import FormatDate from '@/components/common/FormatDate';
import DescriptionIcon from '@/lib/vendor/@material-ui/icons/src/Description';
import MessageIcon from '@/lib/vendor/@material-ui/icons/src/Message';
import ReplayIcon from '@/lib/vendor/@material-ui/icons/src/Replay';
import { htmlToTextDefault } from '@/lib/htmlToText';
import { truncate } from '@/lib/editor/ellipsize';
import RejectContentButton from '../RejectContentButton';
import KeystrokeDisplay from './KeystrokeDisplay';
import HoverOver from '@/components/common/HoverOver';
import type { InboxAction } from './inboxReducer';
import { useRerunLlmCheck } from './useRerunLlmCheck';
import LLMScoreBadge from './LLMScoreBadge';
import { extractRejectionReasonSummary } from '@/lib/rejectionReasonSummary';
import { AUTOMATED_REJECTION_MARKER } from '@/lib/collections/automatedContentEvaluations/constants';
import { isAwaitingReview } from '@/lib/collections/users/reviewGroups';

const STATUS_CLASSES = "ml-2 shrink-0 rounded-sm px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap uppercase";

type ContentItem = SunshinePostsList | SunshineCommentsList;

const isPost = (item: ContentItem): item is SunshinePostsList => {
  return !('postId' in item);
};

const ModerationUserContentItem = ({
  item,
  isFocused,
  isRunningLlmCheck,
  onOpen,
  onReject,
  appealStatus,
  dispatch,
}: {
  item: ContentItem;
  isFocused: boolean;
  isRunningLlmCheck: boolean;
  onOpen: () => void;
  /** Selects this item and opens the sidebar's reject composer for it. */
  onReject: () => void;
  appealStatus?: RejectionAppealStatus;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  const karma = item.baseScore ?? 0;
  const karmaClass = karma < 0 ? "text-error-main" : karma < 3 ? "text-grey-600" : "text-primary-main";

  const itemIsPost = isPost(item);
  const contentHtml = item.contents?.html ?? '';
  const contentText = htmlToTextDefault(contentHtml);
  const truncatedText = truncate(contentText, 100, 'characters');

  const contentWrapper = itemIsPost 
    ? { collectionName: 'Posts' as const, document: item }
    : { collectionName: 'Comments' as const, document: item };

  const automatedContentEvaluations = 'automatedContentEvaluations' in item ? item.automatedContentEvaluations : null;

  // Show the rerun button when there's no ACE or when ACE is missing the Pangram score
  const showRerunButton = !automatedContentEvaluations || automatedContentEvaluations.pangramScore === null;

  const collectionName = itemIsPost ? 'Posts' as const : 'Comments' as const;
  const { handleRerunLlmCheck } = useRerunLlmCheck(
    item._id,
    collectionName,
    dispatch
  );

  const onRerunClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    void handleRerunLlmCheck();
  }, [handleRerunLlmCheck]);

  const evaluationBadge = (
    <LLMScoreBadge
      documentId={item._id}
      automatedContentEvaluations={automatedContentEvaluations}
      contentHtml={contentHtml}
      contentType={itemIsPost ? 'Post' : 'Comment'}
      stopPropagation
    />
  );

  const rejectedReasonSummary = useMemo(
    () => item.rejectedReason ? extractRejectionReasonSummary(item.rejectedReason) : [],
    [item.rejectedReason]
  );

  // Autorejections all share one boilerplate reason, so don't show it.
  const isAutorejected = !!item.rejectedReason?.includes(AUTOMATED_REJECTION_MARKER);
  const rejectionLabel = isAutorejected
    ? 'Autorejected'
    : (rejectedReasonSummary[0] ?? 'Rejected');

  const rejectedReasonText = item.rejectedReason
    ? truncate(htmlToTextDefault(item.rejectedReason), 80, 'characters')
    : '[No reason provided]';

  return (
    <div
      className={classNames(
        "flex min-w-0 cursor-pointer items-center overflow-hidden border-b border-b-grey-alpha/10 px-5 py-3 transition-[background-color] duration-100 hover:bg-grey-50",
        isFocused && "border-l-[3px] border-l-primary-main bg-grey-100 pl-[17px]",
      )}
      onClick={onOpen}
    >
      {itemIsPost ? (
        <DescriptionIcon className="size-3.5 shrink-0 text-grey-500" />
      ) : (
        <MessageIcon className="size-3.5 shrink-0 text-grey-500" />
      )}
      
      <div className={classNames("mr-3 min-w-5 shrink-0 text-right text-[13px] font-medium", karmaClass)}>
        {karma}
      </div>
      
      <div className="mr-1 min-w-6 shrink-0 text-[13px] text-grey-600">
        <FormatDate date={item.postedAt} />
      </div>

      <div className="mr-3 min-w-[100px] flex-1 overflow-hidden">
        {itemIsPost && (
          <div className="mb-0.5 truncate text-[14px] font-medium text-grey-900">{item.draft ? `[Draft] ${item.title}` : item.title}</div>
        )}
        <div className="truncate text-[13px] text-grey-600">{truncatedText}</div>
      </div>

      {appealStatus && (
        <div className={classNames(STATUS_CLASSES, "bg-warning-translucent text-amber")}>
          Appeal {appealStatus}
        </div>
      )}

      {item.reviewedByUserId && (
        <div className={classNames(STATUS_CLASSES, "bg-primary-light text-primary-dark")}>
          Reviewed
        </div>
      )}
      
      {item.rejected && (
        <div className="flex max-w-[168px] shrink-0 flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <HoverOver
              title={<div className="max-h-[300px] overflow-y-auto [&_ul]:my-0 [&_ul]:pl-4">
                {rejectedReasonSummary.length > 1
                  ? <ul>{rejectedReasonSummary.map((sentence, i) => <li key={i}>{sentence}</li>)}</ul>
                  : (rejectedReasonSummary[0] ?? '[No reason provided]')}
              </div>}
              placement="auto-end"
              clickable
            >
              <div className={classNames(
                "ml-2 shrink-0 rounded-sm bg-error-light px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-error-dark",
                isAutorejected ? "uppercase" : "max-w-[100px] overflow-hidden text-ellipsis normal-case",
              )}>
                {rejectionLabel}
              </div>
            </HoverOver>
            {evaluationBadge}
          </div>
          {isAutorejected && <div className="ml-2 max-w-[300px] truncate text-[11px] text-grey-600">{rejectedReasonText}</div>}
        </div>
      )}

      {!item.rejected && automatedContentEvaluations && (
        <div className="ml-2 flex shrink-0 gap-1.5">
          {evaluationBadge}
        </div>
      )}

      {showRerunButton && (
        <button
          className="flex cursor-pointer items-center gap-1 rounded-sm border-none bg-grey-200 px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-grey-700 transition-[background-color] duration-100 hover:bg-grey-300 disabled:cursor-not-allowed disabled:opacity-50"
          onClick={onRerunClick}
          disabled={isRunningLlmCheck}
          title={automatedContentEvaluations ? "Re-run LLM check (score missing)" : "Run LLM check"}
        >
          <ReplayIcon className={classNames(
            "size-3",
            isRunningLlmCheck && "animate-[moderationSpinner_1s_linear_infinite]",
          )} />
          {isRunningLlmCheck ? 'Checking...' : 'LLM'}
        </button>
      )}

      {isAwaitingReview(item, itemIsPost ? 'Posts' : 'Comments') && (
        <div className="ml-2 flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <RejectContentButton contentWrapper={contentWrapper} onReject={onReject} />
          <KeystrokeDisplay keystroke="R" />
        </div>
      )}
    </div>
  );
};

export default ModerationUserContentItem;
