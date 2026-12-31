import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import classNames from 'classnames';
import { commentExcerptFromHTML } from '../../../lib/editor/ellipsize'
import { getLlmReplyHtml } from '@/lib/llmReplies/helpers';
import { useLocation } from '@/lib/routeUtil';
import { useFilteredCurrentUser } from '../../common/withUser'
import { userCanSeeDeletedCommentContents } from '@/lib/collections/comments/helpers';
import { nofollowKarmaThreshold } from '@/lib/instanceSettings';
import ContentStyles from '../../common/ContentStyles';
import { VotingProps } from '../../votes/votingProps';
import { ContentItemBody } from '../../contents/ContentItemBody';
import { type ContentItemBodyImperative, type ContentReplacedSubstringComponentInfo } from '../../contents/contentBodyUtil';

import { getVotingSystemByName } from '../../../lib/voting/getVotingSystem';
import CommentDeletedMetadata from "./CommentDeletedMetadata";
import InlineReactSelectionWrapper from "../../votes/lwReactions/InlineReactSelectionWrapper";
import type { ContentStyleType } from '@/components/common/ContentStylesValues';

const CommentBody = ({comment, commentBodyRef, collapsed, truncated, postPage, voteProps, className}: {
  comment: CommentsList,
  commentBodyRef?: React.RefObject<ContentItemBodyImperative|null>|null,
  collapsed?: boolean,
  truncated?: boolean,
  postPage?: boolean,
  voteProps?: VotingProps<VoteableTypeClient>
  className?: string,
}) => {
  const { forumType } = useForumType();
  const { pathname } = useLocation();
  const canSeeDeletedContents = useFilteredCurrentUser(userCanSeeDeletedCommentContents);

  // Do not truncate for users who have disabled it in their user settings
  const truncationDisabledByUserConfig = useFilteredCurrentUser((u) => u && (postPage ? u.noCollapseCommentsPosts : u.noCollapseCommentsFrontpage));
  const { html = "" } = comment.contents || {}

  const bodyClasses = classNames(
    "max-w-full overflow-hidden",
    className,
    comment.answer && "mb-[0.5em] [&_.read-more-button_a]:bg-none [&_.read-more-button_a]:text-shadow-none",
    comment.retracted && "line-through",
  );

  const showDeletedContents = comment.deleted && !collapsed && canSeeDeletedContents;
  if (comment.deleted && !showDeletedContents) { return <CommentDeletedMetadata documentId={comment._id}/> }
  if (collapsed) { return null }

  const showExcerpt = !!truncated && !truncationDisabledByUserConfig;
  let innerHtml: string;
  if (comment.llmRunId) {
    innerHtml = getLlmReplyHtml(comment, comment.llmRunId, showExcerpt, pathname);
  } else if (showExcerpt) {
    innerHtml = commentExcerptFromHTML(comment, postPage);
  } else {
    innerHtml = html ?? '';
  }

  let contentType: ContentStyleType;
  if (comment.answer) {
    contentType = 'answer';
  } else if (comment.debateResponse) {
    contentType = 'debateResponse';
  } else {
    contentType = 'comment';
  }
  
  const votingSystem = getVotingSystemByName(comment.votingSystem);
  let highlights: ContentReplacedSubstringComponentInfo[]|undefined = undefined;
  if (voteProps && votingSystem.getCommentHighlights) {
    highlights = votingSystem.getCommentHighlights({comment, voteProps});
  }

  const contentBody = <ContentStyles contentType={contentType} className="CommentBody-root relative [&_.read-more-button]:cursor-pointer [&_.read-more-button]:text-[0.85em] [&_.read-more-button]:text-grey-600 [&_.read-more-button_a]:visited:text-link-color">
    <ContentItemBody
      ref={commentBodyRef ?? undefined}
      className={bodyClasses}
      dangerouslySetInnerHTML={{__html: innerHtml }}
      description={`comment ${comment._id}`}
      nofollow={(comment.user?.karma || 0) < nofollowKarmaThreshold.get(forumType)}
      replacedSubstrings={highlights}
      contentStyleType={contentType}
      justified
    />
  </ContentStyles>

  if (showDeletedContents) {
    return <>
      <CommentDeletedMetadata documentId={comment._id}/>
      {contentBody}
    </>
  } else if (votingSystem.hasInlineReacts && voteProps) {
    return <InlineReactSelectionWrapper contentRef={commentBodyRef} voteProps={voteProps} styling="comment" >
      {contentBody}
    </InlineReactSelectionWrapper>
  } else {
    return contentBody
  }
}

export default CommentBody;


