import React, { useMemo } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { Thread, Comment } from '@/components/lexical/commenting';
import { SUGGESTION_SUMMARY_KIND } from '@/components/editor/lexicalPlugins/suggestedEdits/Utils';
import { formatSuggestionSummary } from '@/components/editor/lexicalPlugins/suggestedEdits/suggestionSummaryUtils';
import { CommentsComposer, SuggestionStatusOrActions, acceptSuggestionThread, rejectSuggestionThread } from '@/components/lexical/plugins/CommentPlugin/CommentPluginComponents';
import ForumIcon from '@/components/common/ForumIcon';
import classNames from 'classnames';
import moment from 'moment';

const COMMENT_AUTHOR_CLASSES = "text-[12px] font-semibold text-grey-900";
const COMMENT_HEADER_WITH_ACTIONS_CLASSES = "flex items-center justify-between gap-1.5";
const COMMENT_HEADER_LEFT_CLASSES = "flex min-w-0 items-baseline gap-1.5";

/**
 * The contents of a single comment or suggestion thread: the suggestion
 * summary (for suggestion threads), the comments, resolve/accept/reject
 * actions, and optionally a reply box. Used both for side comments in the
 * right margin and for the comment-thread popover shown at narrower widths.
 */
export const CommentThreadCard = ({
  thread,
  showReplyComposer,
  alwaysShowActions = false,
  submitAddComment,
  onResolve,
  commentsListClassName,
}: {
  thread: Thread;
  showReplyComposer: boolean;
  /** If false, the resolve/accept/reject buttons are only shown on hover */
  alwaysShowActions?: boolean;
  submitAddComment: (comment: Comment, isInlineComment: boolean, thread?: Thread) => void;
  onResolve: () => void;
  commentsListClassName?: string;
}) => {
  const [editor] = useLexicalComposerContext();
  const isSuggestion = thread.threadType === 'suggestion';

  const summaryComment = isSuggestion
    ? thread.comments.find((c) => c.commentKind === SUGGESTION_SUMMARY_KIND)
    : undefined;
  const summaryText = useMemo(
    () => summaryComment?.content ? formatSuggestionSummary(summaryComment.content) : null,
    [summaryComment?.content],
  );

  const visibleComments = thread.comments.filter(
    (c) => !c.deleted && c.commentKind !== SUGGESTION_SUMMARY_KIND,
  );

  const suggestionStatus = thread.status ?? 'open';

  return (
    <div className="group/comment-thread-card type-comment">
      <div className={commentsListClassName}>
        {isSuggestion && summaryComment && (
          <div className="px-3 py-2">
            <div className={COMMENT_HEADER_WITH_ACTIONS_CLASSES}>
              <div className={COMMENT_HEADER_LEFT_CLASSES}>
                <span className={COMMENT_AUTHOR_CLASSES}>{summaryComment.author}</span>
                <span className="text-[11px] text-grey-500">
                  {moment(summaryComment.timeStamp).fromNow()}
                </span>
              </div>
              <div className={classNames(
                "shrink-0 transition-opacity duration-150 ease-in-out group-hover/comment-thread-card:opacity-100",
                alwaysShowActions ? "opacity-100" : "opacity-0",
              )} onClick={(e) => e.stopPropagation()}>
                <SuggestionStatusOrActions
                  status={suggestionStatus}
                  suggestionAuthorId={summaryComment.authorId}
                  onAccept={() => acceptSuggestionThread(editor, thread)}
                  onReject={() => rejectSuggestionThread(editor, thread)}
                />
              </div>
            </div>
            {summaryText && (
              <p className="m-0 text-[13px] leading-[1.5] whitespace-pre-wrap text-grey-800 italic">{summaryText}</p>
            )}
          </div>
        )}
        <ul className="m-0 list-none p-0">
          {visibleComments.map((comment, index) => (
            <li key={comment.id} className="px-3 py-2">
              {index === 0 && !isSuggestion ? (
                <div className={COMMENT_HEADER_WITH_ACTIONS_CLASSES}>
                  <div className={COMMENT_HEADER_LEFT_CLASSES}>
                    <span className={COMMENT_AUTHOR_CLASSES}>{comment.author}</span>
                    <span className="text-[11px] text-grey-500">
                      {moment(comment.timeStamp).fromNow()}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={classNames(
                      "size-4 shrink-0 cursor-pointer bg-transparent p-0 text-grey-500 transition-opacity duration-150 ease-in-out group-hover/comment-thread-card:opacity-100 hover:text-grey-800",
                      alwaysShowActions ? "opacity-100" : "opacity-0",
                    )}
                    onClick={(e) => {
                      e.stopPropagation();
                      onResolve();
                    }}
                    title="Resolve thread"
                  >
                    <ForumIcon icon="Check" className="[--icon-size:16px]" />
                  </button>
                </div>
              ) : (
                <div className="mb-0.5 flex items-baseline gap-1.5">
                  <span className={COMMENT_AUTHOR_CLASSES}>{comment.author}</span>
                  <span className="text-[11px] text-grey-500">
                    {moment(comment.timeStamp).fromNow()}
                  </span>
                </div>
              )}
              <p className="m-0 text-[13px] leading-[1.5] whitespace-pre-wrap text-grey-800">
                {comment.content}
              </p>
            </li>
          ))}
        </ul>
      </div>
      {showReplyComposer && (
        <div className="relative border-t border-grey-alpha/8" onClick={(e) => e.stopPropagation()}>
          <CommentsComposer
            submitAddComment={submitAddComment}
            thread={thread}
            placeholder="Reply..."
          />
        </div>
      )}
    </div>
  );
};
