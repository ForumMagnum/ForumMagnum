import { useForumType } from '@/components/hooks/useForumType';
import React, { useState } from 'react';
import classNames from 'classnames';
import { useCurrentUser } from '../common/withUser';
import { AnalyticsContext } from '../../lib/analyticsEvents';
import type { SyntheticQualitativeVote } from './ReviewVotingPage';
import { postGetCommentCount } from "../../lib/collections/posts/helpers";
import { eligibleToNominate, getCostData, ReviewPhase, ReviewYear } from '../../lib/reviewUtils';
import PostsItemReviewVote from './PostsItemReviewVote';
import { useRecordPostView } from '../hooks/useRecordPostView';
import { usePostsItem } from '../posts/usePostsItem';
import PostsTitle from "../posts/PostsTitle";
import LWTooltip from "../common/LWTooltip";
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";
import MetaInfo from "../common/MetaInfo";
import ReviewVotingButtons from "./ReviewVotingButtons";
import PostsItemComments from "../posts/PostsItemComments";
import PostsItem2MetaInfo from "../posts/PostsItem2MetaInfo";
import ReviewPostComments from "./ReviewPostComments";
import PostInteractionStripe from "./PostInteractionStripe";
import UsersNameDisplay from "../users/UsersNameDisplay";
import ForumIcon from "../common/ForumIcon";
import PostsItemNewCommentsWrapper from "../posts/PostsItemNewCommentsWrapper";
import { maybeDate } from '@/lib/utils/dateUtils';
import { useCommentBodyClassName } from '@/components/common/ContentStyles';

export type voteTooltipType = 'Showing votes by 1000+ Karma LessWrong users'|'Showing all votes'|'Showing votes from Alignment Forum members'

const hasUnreadComments = (visitedDate: Date|null, lastCommentedAt: Date | null) => {
  if (!lastCommentedAt) return false
  if (!visitedDate) return true
  return visitedDate < lastCommentedAt
}

const ReviewVoteTableRow = ({post, index, dispatch, costTotal, expandedPostId, handleSetExpandedPost, currentVote, showKarmaVotes, reviewPhase, reviewYear, voteTooltip}: {
  post: PostsReviewVotingList,
  index: number,
  costTotal?: number,
  dispatch: React.Dispatch<SyntheticQualitativeVote>,
  showKarmaVotes: boolean,
  expandedPostId?: string|null,
  handleSetExpandedPost: (post: PostsReviewVotingList, openReviewBox?: boolean) => void,
  currentVote: SyntheticQualitativeVote|null,
  reviewPhase: ReviewPhase,
  reviewYear: ReviewYear,
  voteTooltip: voteTooltipType
}) => {
  const { forumType } = useForumType();
  const commentBodyClassName = useCommentBodyClassName();
  const currentUser = useCurrentUser()

  const [markedVisitedAt, setMarkedVisitedAt] = useState<Date|null>(null);
  const { recordPostView } = useRecordPostView(post);
  const markAsRead = () => {
    void recordPostView({post, extraEventProperties: {type: "markAsRead"}})
    setMarkedVisitedAt(new Date()) 
  }

  const { commentTerms } = usePostsItem({post})

  const expanded = expandedPostId === post._id

  const currentUserIsAuthor = currentUser && (post.userId === currentUser._id || post.coauthors?.map(author => author?._id).includes(currentUser._id))

  const allVotes = post.reviewVotesAllKarma || []

  let positiveVoteCountText = "0"
  let positiveVoteCountTooltip = "0 positive votes"
  if (post.positiveReviewVoteCount === 1) {
    positiveVoteCountText = "1"
    positiveVoteCountTooltip = "1 positive vote"
  }
  if (post.positiveReviewVoteCount > 1) {
    positiveVoteCountText = "2+"
    positiveVoteCountTooltip = "2 or more positive votes"
  }

  // get the user's review vote. Use the quadraticScore if it exists (used in 2018 and 2019), 
  // otherwise use the qualitative score display. 
  const qualitativeScore = post.currentUserReviewVote?.qualitativeScore;
  const qualitativeScoreDisplay = qualitativeScore ? getCostData({costTotal})[qualitativeScore].value : "";
  // note: this needs to be ||, not ??, because quadraticScore defaults to 0 rather than null
  const userReviewVote = post.currentUserReviewVote?.quadraticScore || qualitativeScoreDisplay;

  const visitedDate = markedVisitedAt ?? maybeDate(post.lastVisitedAt);
  const unreadComments = hasUnreadComments(visitedDate, maybeDate(post.lastCommentedAt));

  const [commentsVisible, setCommentsVisible] = useState(false);

  const toggleComments = () => {
    setCommentsVisible(!commentsVisible);
  };
  

  // TODO: debug reviewCount = null
  return <AnalyticsContext pageElementContext="voteTableRow">
    <div className={classNames(
      "group/review-vote-table-row relative border-b bg-panel-default max-sm:mb-0.5",
      reviewPhase === "VOTING" ? "mt-5 border border-grey-alpha/10 shadow-[0_1px_3px_0_--alpha(var(--lw-color-grey-alpha)/5%)]" : "border-b-grey-alpha/15 max-sm:shadow-default",
      expanded && "opacity-100",
    )} onClick={markAsRead}>
      {showKarmaVotes && <PostInteractionStripe post={post}/>}
      <div className={classNames(
        "flex items-center justify-start max-sm:flex-wrap",
        reviewPhase === "VOTING" && "flex-wrap",
      )}>
        <div className="absolute top-0 -left-[50px] z-1 flex h-full w-[30px] cursor-pointer items-center justify-center max-md:hidden" onClick={() => handleSetExpandedPost(post)}>
          <ForumIcon
            icon={expanded ? "ChevronRight" : "ChevronLeft"}
            className={classNames(
              "h-full w-full text-[20px] group-hover/review-vote-table-row:opacity-50",
              expanded ? "opacity-100" : "opacity-0",
            )}
          />
        </div>
        <div className={classNames(
          "absolute -left-[35px] w-[30px] shrink-0 cursor-pointer pl-1.5 text-center type-body2 text-[12px] max-md:hidden",
          index < 50 ? "text-grey-900" : "text-grey-500",
        )} onClick={() => handleSetExpandedPost(post, true)}>
          {index + 1}
        </div>
        <div className={classNames(
          "mr-auto pt-2.5 pr-[18px] pb-2 pl-4 max-sm:bg-panel-default",
          reviewPhase === "VOTING" ? "w-full max-w-[calc(100%_-_50px)]" : "max-w-[calc(100%_-_240px)] max-sm:max-w-[calc(100%_-_100px)]",
        )}>
          <PostsTooltip post={post} flip={false}>
            <PostsTitle post={post} showIcons={false} wrap curatedIconLeft={false} />
          </PostsTooltip>
          <span className="text-[1rem] text-grey-500 type-content-numerals">
            <UsersNameDisplay user={post.user}/>
          </span>
        </div>
        <div className="mr-2">
          <PostsItemComments
            small={false}
            commentCount={postGetCommentCount(post, forumType)}
            unreadComments={unreadComments}
            newPromotedComments={false}
            onClick={toggleComments}
          />
        </div>
        {reviewPhase === "VOTING" && <div className="relative -left-1.5 w-full">
          <ReviewPostComments
            singleLine
            hideReviewVoteButtons
            singleLineCollapse
            placeholderCount={post.reviewCount}
            terms={{
              view: "reviews",
              reviewYear: reviewYear, 
              postId: post._id
            }}
            post={post}
          />
        </div>}
        {reviewPhase === "NOMINATIONS" && <PostsItem2MetaInfo className="mr-2 w-[30px] text-center">
          <LWTooltip title={<div>
            <div>This post has {positiveVoteCountTooltip}.</div>
            <div><em>(It needs at least 2 to proceed to the Review Phase.)</em></div>
          </div>}>
            { positiveVoteCountText }
          </LWTooltip>
        </PostsItem2MetaInfo>}
        {(reviewPhase === "NOMINATIONS" || reviewPhase === "REVIEWS" || reviewPhase === "COMPLETE") && <PostsItem2MetaInfo className="mr-2 w-[30px] text-center">
          <LWTooltip title={`This post has ${post.reviewCount} review${post.reviewCount !== 1 ? "s" : ""}`}>
            { post.reviewCount }
          </LWTooltip>
        </PostsItem2MetaInfo>}
        {(reviewPhase === "REVIEWS" || reviewPhase === "COMPLETE") && <div className="flex items-center self-stretch bg-grey-200 p-2.5 max-sm:w-full max-sm:p-[7px] max-sm:text-center">
          <LWTooltip title={voteTooltip} placement="top-end">
            <div className="w-[140px] text-[12px] type-content-numerals max-sm:order-1 max-sm:ml-auto max-sm:w-full">
              { allVotes.map((v, i)=>
                <span className="mr-[3px] inline-block cursor-pointer p-0.5 font-medium text-slightly-dim" key={`${post._id}${i}H`}>
                  {v}
                </span>
              )}
            </div>
          </LWTooltip>
          {eligibleToNominate(currentUser) && <div className="ml-1.5 max-sm:order-0 max-sm:mr-2.5">
            <PostsItemReviewVote post={post} marginRight={false}/>
          </div>}
          {currentUserIsAuthor && <LWTooltip title="You can't vote on your own posts">
            <div className="w-10 cursor-default text-center type-small-text text-grey-500 type-content-numerals">Can't Vote</div>
          </LWTooltip>}
          
          {/* if you're looking at an old review, just show your vote (without the ability to change it) */}
          {reviewPhase === "COMPLETE" && !currentUserIsAuthor && <LWTooltip title={"Your review vote for this post"}>
            <span className={classNames(
              "inline-block w-[30px] border border-grey-300 text-center text-[1rem]",
              commentBodyClassName,
            )}>{userReviewVote}</span>
          </LWTooltip>}
        </div>}
        {(reviewPhase === "NOMINATIONS" || reviewPhase === "VOTING") && eligibleToNominate(currentUser) && <div className={classNames(
          "flex items-center self-stretch p-2.5 max-sm:p-[7px] max-sm:text-center",
          reviewPhase === "VOTING" ? "ml-auto bg-transparent max-sm:w-auto" : "bg-grey-200 max-sm:w-full",
        )}>
          {!currentUserIsAuthor && <div onClick={(e) => e.stopPropagation()}>
            <ReviewVotingButtons post={post} dispatch={dispatch} costTotal={costTotal} currentUserVote={currentVote} />
          </div>}
          {currentUserIsAuthor && <MetaInfo className="w-[188px] text-center">You can't vote on your own posts</MetaInfo>}
        </div>}
      </div>
      {commentsVisible && <div className="ml-4" onClick={toggleComments}>
        <PostsItemNewCommentsWrapper
          terms={commentTerms}
          post={post}
          treeOptions={{
            highlightDate: maybeDate(post.lastVisitedAt) ?? undefined,
            condensed: true,
          }}
        />
      </div>}
    </div>
  </AnalyticsContext>
}

export default ReviewVoteTableRow;


