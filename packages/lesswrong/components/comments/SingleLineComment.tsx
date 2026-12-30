import { useForumType } from '@/components/hooks/useForumType';
import { registerComponent } from '../../lib/vulcan-lib/components';
import React from 'react';
import { useHover } from '../common/withHover';
import classNames from 'classnames';
import withErrorBoundary from '../common/withErrorBoundary';
import { commentGetKarma } from '../../lib/collections/comments/helpers'
import { isMobile } from '../../lib/utils/isMobile'
import { CommentTreeOptions } from './commentTree';
import { metaNoticeClassName } from "./CommentsItem/metaNoticeStyles";
import FormatDate from "../common/FormatDate";
import ShowParentComment from "./ShowParentComment";
import CommentUserName from "./CommentsItem/CommentUserName";
import CommentShortformIcon from "./CommentsItem/CommentShortformIcon";
import PostsItemComments from "../posts/PostsItemComments";
import ContentStyles from "../common/ContentStyles";
import LWPopper from "../common/LWPopper";
import CommentPool from "./CommentPool/CommentPool";
import { truncatedInitialStates } from "./CommentPool/standardInitialStates";

const BOX_CLASSES = "my-0 rounded-sm px-2 whitespace-nowrap text-dim60";

const COMMENT_INFO_CLASSES = "SingleLineComment-commentInfo flex";
const LEADING_INFO_CLASSES = "inline-block shrink-0 grow-0 pt-[5px] pr-[5px] text-center";
const ODD_CLASSES = "SingleLineComment-odd bg-panel-default hover:bg-grey-110";

const SingleLineComment = ({treeOptions, comment, nestingLevel, isParentHidden, showDescendentCount }: {
  treeOptions: CommentTreeOptions,
  comment: CommentsList,
  nestingLevel: number,
  /** Whether this is a reply to a comment that isn't being shown above it */
  isParentHidden: boolean,
  showDescendentCount?: boolean,
}) => {
  const { forumType } = useForumType();
  const {anchorEl, hover, eventHandlers} = useHover();
  
  if (!comment) return null
  
  const { enableHoverPreview=true, hideSingleLineMeta, post, singleLinePostTitle, deemphasizeCommentsExcludingUserIds } = treeOptions;

  const contentToRender = comment.title || comment.contents?.plaintextMainText;
  const isModelText = !!comment.llmRunId && !!comment.contents?.html?.includes('class="llm-content-block"');
  const displayHoverOver = hover && ((comment.baseScore ?? 0) > -5) && !isMobile() && enableHoverPreview
  const renderHighlight = ((comment.baseScore ?? 0) > -5) && !comment.deleted

  const effectiveNestingLevel = nestingLevel + (treeOptions.switchAlternatingHighlights ? 1 : 0);
  
  const deempphasizeComment = !!deemphasizeCommentsExcludingUserIds && !deemphasizeCommentsExcludingUserIds.has(comment.userId ?? '')

  return (
    <div className="relative cursor-pointer" {...eventHandlers}>
      <ContentStyles
        contentType={comment.answer ? "post" : "comment"}
        className={classNames(
          BOX_CLASSES,
          COMMENT_INFO_CLASSES,
          (effectiveNestingLevel%2) === 0 ? "bg-grey-140 hover:bg-grey-300 dark:bg-transparent" : ODD_CLASSES,
          comment.answer && "text-body2 [&_a]:bg-none [&_a]:text-primary [&_a]:text-shadow-none [&_a]:hover:text-primary",
          deempphasizeComment && "opacity-50",
        )}
      >
        {post && <CommentShortformIcon comment={comment} post={post} simple/>}

        {isParentHidden && <span className="relative top-[5px]">
          <ShowParentComment />
        </span>}
        {!comment.draft && <span className={LEADING_INFO_CLASSES}>
          {commentGetKarma(comment, forumType)}
        </span>}
        {comment.draft && <span className={LEADING_INFO_CLASSES}>
          [Draft]
        </span>}
        <CommentUserName
          comment={comment}
          simple
          className="mr-2.5 inline-block p-[5px] font-semibold [&_a]:text-normal [&_a]:hover:text-normal"
        />
        {!hideSingleLineMeta && <span className="inline-block px-2 py-[5px]">
          <FormatDate date={comment.postedAt} tooltip={false}/>
        </span>}
        {renderHighlight && <ContentStyles contentType="comment" className={classNames(
          "my-0 inline grow overflow-hidden p-[5px] text-ellipsis **:inline [&_blockquote]:hidden [&_br]:hidden [&_figure]:hidden [&_img]:hidden [&_p]:mr-1.5 [&_strong]:font-normal",
          // Safari shows a native tooltip with the full text of ellipsis-truncated
          // elements, which duplicates our hover preview. An empty block-level
          // pseudo-element suppresses it.
          "after:block",
          isModelText && "font-[family-name:'cronos-pro',serif]",
        )}>
          {singleLinePostTitle && <span className={classNames("mr-5", metaNoticeClassName)}>{post?.title}</span>}
          { comment.nominatedForReview && !hideSingleLineMeta && <span className={classNames(
            "mr-2",
            metaNoticeClassName,
          )}>Nomination</span>}
          { comment.reviewingForReview && !hideSingleLineMeta && <span className={classNames(
            "mr-2",
            metaNoticeClassName,
          )}>Review</span>}
          { comment.promoted && !hideSingleLineMeta && <span className={classNames("mr-2", metaNoticeClassName)}>Pinned</span>}
          {contentToRender}
        </ContentStyles>}
        {showDescendentCount && comment.descendentCount>0 && <PostsItemComments
          small={true}
          commentCount={comment.descendentCount}
          unreadComments={false}
          newPromotedComments={false}
        />}
      </ContentStyles>
      <LWPopper
        open={displayHoverOver}
        anchorEl={anchorEl}
        placement="bottom-end"
        clickable={false}
      >
          <div className="w-[400px] shadow-lw-card">
            <CommentPool
              comments={[comment]}
              treeOptions={{
                ...treeOptions,
                hideReply: true,
                hideVoteBottom: true,
                initialShowEdit: false,
                switchAlternatingHighlights: false,
                showEditInContext: false
              }}
              getInitialStates={truncatedInitialStates}
              hoverPreview
              ignoreUrl
            />
          </div>
      </LWPopper>
    </div>
  )
};

export const SingleLineCommentPlaceholder = ({nestingLevel}: {
  nestingLevel: number
}) => {
  return <div className="relative cursor-pointer">
    <ContentStyles
      contentType={"comment"}
      className={classNames(
        BOX_CLASSES,
        COMMENT_INFO_CLASSES,
        "h-[30px]",
        (nestingLevel%2) === 0 ? "bg-grey-140 hover:bg-grey-300 dark:bg-transparent" : ODD_CLASSES,
      )}
    >{" "}</ContentStyles>
  </div>
}

export default registerComponent('SingleLineComment', SingleLineComment, {
  hocs: [withErrorBoundary],
  areEqual: {
    treeOptions: "shallow",
  },
});
