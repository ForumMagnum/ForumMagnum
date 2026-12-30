import React, {useRef, useState} from 'react';
import {useCurrentUser} from '../common/withUser';
import {DebateResponseWithReplies} from './DebateResponseBlock';
import classNames from 'classnames';
import { safeForDarkMode } from '@/components/hooks/defineStyles';
import {useVote} from '../votes/withVote';
import {getVotingSystemByName} from '../../lib/voting/getVotingSystem';
import type { ContentItemBodyImperative } from '../contents/contentBodyUtil';
import CommentUserName from "./CommentsItem/CommentUserName";
import CommentsItemDate from "./CommentsItem/CommentsItemDate";
import CommentBody from "./CommentsItem/CommentBody";
import CommentsEditForm from "./CommentsEditForm";
import CommentsMenu from "../dropdowns/comments/CommentsMenu";
import DebateCommentsListSection from "./DebateCommentsListSection";
import HoveredReactionContextProvider from "../votes/lwReactions/HoveredReactionContextProvider";
import { commentBottomComponents } from '@/lib/voting/votingSystemComponents';
import type { VotingSystemName } from '@/lib/voting/votingSystemNames';

const PARTICIPANT_BORDER_CLASSES = [
  safeForDarkMode("border-[#1192e8]"),
  safeForDarkMode("border-[#198038]"),
  safeForDarkMode("border-[#b28600]"),
  safeForDarkMode("border-[#9f1853]"),
  safeForDarkMode("border-[#a56eff]"),
  safeForDarkMode("border-[#6c7bff]"),
];

const getParticipantBorderStyle = (participantIndex: number) =>
  PARTICIPANT_BORDER_CLASSES[participantIndex] ?? PARTICIPANT_BORDER_CLASSES[0];

export const DebateResponse = ({comment, replies, idx, responseCount, orderedParticipantList, post}: {
  comment: CommentsList,
  replies: CommentsList[],
  idx: number,
  responseCount: number,
  orderedParticipantList: string[],
  responses: DebateResponseWithReplies[],
  post: PostsWithNavigation | PostsWithNavigationAndRevision,
}) => {
    const [showReplyState, setShowReplyState] = useState(false);
    const [showEdit, setShowEdit] = useState(false);
    
    const votingSystemName = (comment.votingSystem || "default") as VotingSystemName;
    const votingSystem = getVotingSystemByName(votingSystemName);
    const voteProps = useVote(comment, "Comments", votingSystem);
    const commentBodyRef = useRef<ContentItemBodyImperative|null>(null); // passed into CommentsItemBody for use in InlineReactSelectionWrapper

    const VoteBottomComponent = commentBottomComponents[votingSystemName]?.() ?? null;

    const fullParticipantSet = new Set([post.userId, ...post.coauthorUserIds]);

    const currentUser = useCurrentUser();

    const isFirstCommentInBlock = idx === 0;
    const isLastCommentInBlock = idx === (responseCount - 1);
    const commentParticipantIndex = orderedParticipantList.indexOf(comment.userId ?? '');
    const readerIsParticipant = currentUser && fullParticipantSet.has(currentUser._id);

    const showHeader = isFirstCommentInBlock;
    const showInlineReplyForm = isLastCommentInBlock && !readerIsParticipant;
    const showReplyLink = replies.length > 0 || showInlineReplyForm;
    const addBottomMargin = isLastCommentInBlock;
    const borderStyle = getParticipantBorderStyle(commentParticipantIndex);

    const header = showHeader && <>
      <CommentUserName comment={comment} className="mr-1.5" />
      <span>{" " /* Explicit space (rather than just padding/margin) for copy-paste purposes */}</span>
      <CommentsItemDate comment={comment} post={post} />
    </>;

    const menu = <CommentsMenu
      comment={comment}
      post={post}
      showEdit={() => setShowEdit(true)}
      className="float-right -mr-[30px] opacity-0 group-hover/inner-debate-comment:opacity-50"
    />;

    const commentBodyOrEditor = showEdit
    ? <CommentsEditForm
        comment={comment}
        successCallback={() => setShowEdit(false)}
        cancelCallback={() => setShowEdit(false)}
        className="w-full"
        formProps={{ post }}
      />
    : <div>
        <CommentBody comment={comment} voteProps={voteProps} commentBodyRef={commentBodyRef}/>
      </div>;

    const replyLink = showReplyLink && <a className="comments-item-reply-link ml-2.5 min-w-fit text-dim print:hidden" onClick={_e => setShowReplyState(!showReplyState)}>
      Reply <span>({replies.filter(replyComment => replyComment.topLevelCommentId === comment._id).length})</span>
    </a>;

    const replyCommentList =
      <DebateCommentsListSection
        comments={replies}
        totalComments={replies.length}
        post={post}
        newForm={showInlineReplyForm}
        newFormProps={{
          parentComment: comment,
          formStyle: 'minimalist',
        }}
      />;

    const replyState = showReplyState && showReplyLink && replyCommentList;

    return (
      <HoveredReactionContextProvider voteProps={voteProps}>
        <div
          key={`debate-comment-${comment._id}`}
          id={`debate-comment-${comment._id}`}
          className={classNames(
            "group/inner-debate-comment relative mt-1.5 border-l-2 py-2 pr-2 pl-4 type-content-numerals",
            borderStyle,
            addBottomMargin && "mb-4",
          )}
        >
          {header}
          {menu}
          <div className="flex items-end justify-between">
            {commentBodyOrEditor}
          </div>
          {replyState}
          <div className="absolute right-2.5 -bottom-3 flex items-center">
            {VoteBottomComponent && <VoteBottomComponent
              document={comment}
              collectionName="Comments"
              votingSystem={votingSystem}
              commentBodyRef={commentBodyRef}
              voteProps={voteProps}
              post={post}
            />}
            {replyLink}
          </div>
        </div>
      </HoveredReactionContextProvider>
    );
  }


export default DebateResponse;


