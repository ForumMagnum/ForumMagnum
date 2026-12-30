import React from 'react';
import classNames from 'classnames';
import { TRUNCATION_KARMA_THRESHOLD } from '@/lib/editor/ellipsize';
import { Link } from '@/lib/reactRouterWrapper';
import { useCurrentUser } from '@/components/common/withUser';
import LWTooltip from '@/components/common/LWTooltip';
import SettingsButton from '@/components/icons/SettingsButton';
import LoginPopupButton from '@/components/users/LoginPopupButton';
import CommentsNode, { type RootCommentDisplayProps } from '../CommentsNode';
import { useCommentPoolDispatch, useCommentPoolDisplay } from './CommentPoolContext';
import { isTruncatedForCommentCount, POST_COMMENT_COUNT_TRUNCATE_THRESHOLD } from './standardInitialStates';
import { useCommentPoolEffects } from './useCommentPoolEffects';

export interface CommentPoolThreadsProps extends RootCommentDisplayProps {
  /** Don't scroll to or expand a comment because the page's URL links to it */
  ignoreUrl?: boolean
}

export const CommentPoolThreads = ({ ignoreUrl = false, ...rootCommentProps }: CommentPoolThreadsProps) => {
  const { nodes, treeOptions, totalComments, hasTruncatedComments, isLoadingList } = useCommentPoolDisplay();
  useCommentPoolEffects({ ignoreUrl });

  const showTruncationNotice = hasTruncatedComments && isTruncatedForCommentCount(totalComments) && !treeOptions.post?.shortform;

  return <>
    {showTruncationNotice && <TruncationNotice />}
    {/* loadingSpacer makes the comments keep a minimum height while loading a different sorting of them,
        so that the scroll position doesn't move. */}
    <div className={classNames(isLoadingList && "min-h-screen")}>
      {nodes.map(node => <CommentsNode
        key={node.comment._id}
        node={node}
        {...rootCommentProps}
      />)}
    </div>
  </>
}

const TruncationNotice = () => {
  const { isExpandingAll } = useCommentPoolDisplay();
  const dispatch = useCommentPoolDispatch();
  const expandTooltip = `Posts with at least ${POST_COMMENT_COUNT_TRUNCATE_THRESHOLD} comments automatically truncate replies with less than ${TRUNCATION_KARMA_THRESHOLD} karma. Click or press ⌘F to expand all.`;

  return <div className="clear-both mt-6 mb-2.5 flex items-center justify-between text-[14px] text-grey-600">
    <span>
      Some comments are truncated due to high volume. <LWTooltip title={expandTooltip}>
        <a className={classNames(!isExpandingAll && "text-lw-tertiary-main")} onClick={() => dispatch({ type: "expandAll" })}>(⌘F to expand all)</a>
      </LWTooltip>
    </span>
    <TruncationSettingsButton/>
  </div>
}

const TruncationSettingsButton = () => {
  const currentUser = useCurrentUser();

  return currentUser
    ? <LWTooltip title="Go to your settings page to update your Comment Truncation Options">
        <Link to="/account">
          <SettingsButton label={
            <span className="max-sm:hidden">
              Change default truncation settings
            </span>
          }/>
        </Link>
      </LWTooltip>
    : <LoginPopupButton title={"Login to change default truncation settings"}>
        <SettingsButton label={
          <span className="max-sm:hidden">
            Change truncation settings
          </span>
        }/>
      </LoginPopupButton>
}
