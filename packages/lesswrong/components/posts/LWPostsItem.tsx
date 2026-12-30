import { useForumType } from '@/components/hooks/useForumType';
import { registerComponent } from '../../lib/vulcan-lib/components';
import React, { useRef } from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { sequenceGetPageUrl } from "../../lib/collections/sequences/helpers";
import { collectionGetPageUrl } from "../../lib/collections/collections/helpers";
import withErrorBoundary from '../common/withErrorBoundary';
import classNames from 'classnames';
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { cloudinaryCloudName } from '@/lib/instanceSettings';
import { getReviewPhase, postEligibleForReview, postPassedNomination, REVIEW_YEAR } from '../../lib/reviewUtils';
import { PostsItemConfig, usePostsItem } from './usePostsItem';
import PostsItemTrailingButtons, { DismissButton } from './PostsItemTrailingButtons';
import DebateIcon from '@/lib/vendor/@material-ui/icons/src/Forum';
import { highlightMarket } from '@/lib/collections/posts/annualReviewMarkets';
import PostsItemTagRelevance from "../tagging/PostsItemTagRelevance";
import EventVicinity from "../localGroups/EventVicinity";
import PostsItemComments from "./PostsItemComments";
import KarmaDisplay from "../common/KarmaDisplay";
import PostsTitle, { undimReadTitleOnHoverClass } from "./PostsTitle";
import PostsUserAndCoauthors from "./PostsUserAndCoauthors";
import LWTooltip from "../common/LWTooltip";
import PostActionsButton from "../dropdowns/posts/PostActionsButton";
import { PostsItemIcons } from "./PostsItemIcons";
import PostsItem2MetaInfo from "./PostsItem2MetaInfo";
import PostsItemTooltipWrapper from "./PostsItemTooltipWrapper";
import BookmarkButton from "./BookmarkButton";
import PostsItemDate from "./PostsItemDate";
import PostsItemNewCommentsWrapper from "./PostsItemNewCommentsWrapper";
import PostsItemNewDialogueResponses from "./PostsItemNewDialogueResponses";
import AnalyticsTracker from "../common/AnalyticsTracker";
import AddToCalendarButton from "./AddToCalendar/AddToCalendarButton";
import PostsItemReviewVote from "../review/PostsItemReviewVote";
import ReviewPostButton from "../review/ReviewPostButton";
import PostReadCheckbox from "./PostReadCheckbox";
import PostMostValuableCheckbox from "./PostMostValuableCheckbox";
import { ResponseIcon } from "./PostsPage/RSVPs";
import { maybeDate } from '@/lib/utils/dateUtils';
import { isIfAnyoneBuildsItFrontPage } from '../seasonal/styles';
import AnimatedExpansion from '../common/AnimatedExpansion';
import AnimatedCollapse from '../common/AnimatedCollapse';
import { InteractionWrapper, useClickableCell } from '../common/useClickableCell';
import { TooltipGroup } from '../common/TooltipGroup';
import PostsItemTooltipTray, { postsItemTooltipPlacements } from './PostsItemTooltipTray';

export const LW_POSTS_ITEM_CLASSES = "relative min-w-0 max-sm:w-full hover:[&_.PostsItemTrailingButtons-actions]:opacity-20 hover:[&_.PostsItemTrailingButtons-archiveButton]:opacity-20";

export const LW_POSTS_ITEM_BACKGROUND_CLASSES = classNames(
  "w-full bg-panel-banner-ad-translucent backdrop-filter-none dark:backdrop-blur-[10px]",
  isIfAnyoneBuildsItFrontPage("bg-panel-banner-ad-translucent-deep"),
);

export const LW_POSTS_ITEM_ROW_CLASSES = "relative flex cursor-pointer flex-nowrap items-center py-2.5 pr-2.5 pl-1.5 max-sm:flex-wrap max-sm:py-2 max-sm:pl-[5px]";

export const LW_POSTS_ITEM_BOTTOM_BORDER_CLASSES = classNames(
  "border-b-2 border-grey-alpha/5 dark:border-b dark:border-grey-alpha/20",
  isIfAnyoneBuildsItFrontPage("border-b-0"),
);

export const LW_POSTS_ITEM_TITLE_CLASSES = "mr-3 min-h-[26px] max-w-fit flex-1500 overflow-hidden text-ellipsis max-sm:-order-1 max-sm:h-auto max-sm:w-full max-sm:max-w-none max-sm:flex-initial max-sm:pr-2 sm:relative sm:top-[3px] [&_a]:hover:opacity-100 [&_a]:active:opacity-100";
const NEW_COMMENTS_SECTION_CLASSES = "mb-[1.3em] w-full cursor-pointer px-4 pt-2 max-sm:p-0";
const RSVP_COUNT_CLASSES = "relative -top-0.5 text-[1rem] font-[300] text-grey-alpha/90";

export type PostsList2Props = PostsItemConfig;

const LWPostsItem = (props: PostsItemConfig) => {
  const { isLW, forumType } = useForumType();
  const {
    post,
    postLink,
    commentCount,
    tagRel,
    resumeReading,
    sticky,
    renderComments,
    renderDialogueMessages,
    condensedAndHiddenComments,
    toggleComments,
    toggleDialogueMessages,
    showAuthor,
    showDate,
    showTrailingButtons,
    showMostValuableCheckbox,
    showNominationCount,
    showReviewCount,
    showIcons,
    showKarma,
    useCuratedDate,
    annualReviewMarketInfo,
    showReadCheckbox,
    showDraftTag,
    showBottomBorder,
    showDismissButton,
    showArchiveButton,
    showCommentsIcon,
    onDismiss,
    onArchive,
    hasUnreadComments,
    hasNewPromotedComments,
    commentTerms,
    analyticsProps,
    translucentBackground,
    isRead,
    dense,
    curatedIconLeft,
    strikethroughTitle,
    bookmark,
    emphasizeIfNew,
    className,
  } = usePostsItem(props);

  const rowRef = useRef<HTMLDivElement>(null);
  const { onClick: navigateToPost } = useClickableCell({href: postLink, ignoreLinks: true});

  const reviewCountsTooltip = `${post.nominationCount2019 || 0} nomination${(post.nominationCount2019 === 1) ? "" :"s"} / ${post.reviewCount2019 || 0} review${(post.nominationCount2019 === 1) ? "" :"s"}`

  const reviewIsActive = getReviewPhase() === "REVIEWS" || getReviewPhase() === "NOMINATIONS" || getReviewPhase() === "VOTING";

  return (
    <AnalyticsContext {...analyticsProps}>
      <div className={classNames(
        "flex items-center justify-between",
        isIfAnyoneBuildsItFrontPage("flex-col after:h-0.5 after:w-full dark:after:backdrop-blur-[10px]"),
      )}>
        {showReadCheckbox && <div className="mr-2.5">
          <PostReadCheckbox post={post} width={14} />
        </div>}
        <div className={classNames(
          "relative min-w-0 hover:[&_.PostsItemTrailingButtons-actions]:opacity-20 hover:[&_.PostsItemTrailingButtons-archiveButton]:opacity-20",
          !showReadCheckbox && "max-sm:w-full",
          className,
          !translucentBackground && "backdrop-filter-none dark:backdrop-blur-[10px]",
          !translucentBackground && isIfAnyoneBuildsItFrontPage("bg-panel-banner-ad-translucent-deep"),
          !translucentBackground && !showReadCheckbox && "w-full",
          !translucentBackground && !renderComments && "bg-panel-banner-ad-translucent",
          showReadCheckbox && !translucentBackground && "w-[calc(100%_-_24px)]",
          translucentBackground && "w-full backdrop-blur-[1px]",
          translucentBackground && !renderComments && "bg-panel-translucent",
          showBottomBorder && LW_POSTS_ITEM_BOTTOM_BORDER_CLASSES,
          renderComments && "bg-grey-50 max-sm:px-1",
          isRead && !showReadCheckbox && isIfAnyoneBuildsItFrontPage("bg-panel-banner-ad-translucent dark:backdrop-blur-[10px]"),
        )}
        >
          <TooltipGroup anchorRef={rowRef} tray={<PostsItemTooltipTray />}>
            <div
              ref={rowRef}
              // Anchor the trailing buttons to the post row, excluding expanded comments.
              className="relative"
              onClick={navigateToPost}
            >
              <PostsItemTooltipWrapper
                post={post}
                placement={postsItemTooltipPlacements.post}
                className={classNames(
                  "relative flex! cursor-pointer flex-nowrap items-center py-2.5 pl-1.5 hover:bg-panel-posts-item-hover max-sm:flex-wrap max-sm:pl-[5px] dark:hover:bg-panel-banner-ad-translucent-heavy",
                  undimReadTitleOnHoverClass,
                  !!resumeReading ? "pr-0" : "pr-2.5",
                  dense ? "pt-[7px] pb-2" : "max-sm:py-2",
                  !!tagRel && "ml-7",
                )}
              >
                {tagRel && <InteractionWrapper className="contents">
                  <PostsItemTagRelevance tagRel={tagRel} />
                </InteractionWrapper>}
                {showKarma && <PostsItem2MetaInfo className={classNames(
                  "mr-1 w-8 max-sm:mr-2 max-sm:ml-0.5 max-sm:w-auto max-sm:justify-start",
                  highlightMarket(annualReviewMarketInfo, forumType) && "text-review-winner",
                )}>
                  {post.isEvent
                    ? <InteractionWrapper className="contents"><AddToCalendarButton post={post} /></InteractionWrapper>
                    : <KarmaDisplay document={post} placement={postsItemTooltipPlacements.karma} />
                  }
                </PostsItem2MetaInfo>}

                <span className={classNames(
                  "mr-3 min-h-[26px] max-w-fit flex-1500 overflow-hidden text-ellipsis max-sm:-order-1 max-sm:h-auto max-sm:w-full max-sm:max-w-none max-sm:flex-initial max-sm:pr-2 sm:relative [&_a]:hover:opacity-100 [&_a]:active:opacity-100",
                  !!resumeReading ? "-top-[5px]" : "sm:top-[3px]",
                )}>
                  <AnalyticsTracker
                      eventType={"postItem"}
                      eventProps={{mountedPostId: post._id, mountedPostScore: post.score, mountedPostBaseScore: post.baseScore}}
                      captureOnMount={(eventData) => eventData.capturePostItemOnMount}
                      captureOnClick={false}
                  >
                    <PostsTitle
                      postLink={postLink}
                      post={post}
                      read={isRead && !showReadCheckbox} // readCheckbox and post-title read-status don't aesthetically match
                      sticky={sticky}
                      showDraftTag={showDraftTag}
                      curatedIconLeft={curatedIconLeft}
                      strikethroughTitle={strikethroughTitle}
                    />
                  </AnalyticsTracker>
                </span>

                {(resumeReading?.sequence || resumeReading?.collection) &&
                  <div className="text-grey-700 max-sm:-order-1 max-sm:-mt-0.5 max-sm:mb-[3px] max-sm:ml-px max-sm:w-full sm:absolute sm:bottom-[5px] sm:left-[42px] sm:z-next-unread [&_a]:text-primary-main">
                    {resumeReading.numRead ? "Next unread in " : "First post in "}<Link to={
                      resumeReading.sequence
                        ? sequenceGetPageUrl(resumeReading.sequence)
                        : collectionGetPageUrl(resumeReading.collection)
                    }>
                      {resumeReading.sequence ? resumeReading.sequence.title : resumeReading.collection?.title}
                    </Link>
                    {" "}
                    {(resumeReading.numRead>0) && <span>({resumeReading.numRead}/{resumeReading.numTotal} read)</span>}
                  </div>
                }

                {post.isEvent && !post.onlineEvent && <PostsItem2MetaInfo className="mr-3 max-w-[250px] truncate max-sm:ml-0 max-sm:w-auto">
                  <EventVicinity post={post} />
                </PostsItem2MetaInfo>}
                {/* space in-between title and author if there is width remaining */}
                <span className="flex-1 max-sm:hidden" />

                {isLW && post.isEvent && post.rsvpCounts?.yes>=5 && <PostsItem2MetaInfo className="relative top-0.5 max-sm:mr-4">
                  {post.rsvpCounts?.yes && <>
                    <ResponseIcon response="yes"/>
                    <span className={RSVP_COUNT_CLASSES}>{post.rsvpCounts.yes}</span>
                  </>}
                  {post.rsvpCounts?.maybe && <>
                    <ResponseIcon response="maybe"/>
                    <span className={RSVP_COUNT_CLASSES}>{post.rsvpCounts.maybe}</span>
                  </>}
                </PostsItem2MetaInfo>}

                {showAuthor && <PostsItem2MetaInfo className={classNames(
                  "z-post-item-author mr-3 max-w-fit flex-1000! truncate max-sm:ml-0 max-sm:w-auto max-sm:justify-end [&_a]:hover:opacity-100 [&_a]:active:opacity-100",
                  isIfAnyoneBuildsItFrontPage("text-dim60"),
                )}>
                  <InteractionWrapper className="contents">
                    <PostsUserAndCoauthors post={post} abbreviateIfLong={true} newPromotedComments={hasNewPromotedComments} tooltipPlacement={postsItemTooltipPlacements.user}/>
                  </InteractionWrapper>
                </PostsItem2MetaInfo>}

                {!!post.unreadDebateResponseCount && <PostsItem2MetaInfo className="cursor-pointer hover:opacity-50">
                  <InteractionWrapper className="contents">
                    <div className="pl-1 text-primary-main" onClick={!!post.collabEditorDialogue ? toggleDialogueMessages : toggleComments}>
                      <DebateIcon className="relative top-0.5 h-3.5 text-primary-main"/>
                      {post.unreadDebateResponseCount}
                    </div>
                  </InteractionWrapper>
                </PostsItem2MetaInfo>}

                {showDate && <PostsItemDate post={post} useCuratedDate={useCuratedDate} emphasizeIfNew={emphasizeIfNew} tooltipPlacement={postsItemTooltipPlacements.date} />}

                <div className="h-6 grow sm:hidden"/>
                <div className="ml-auto flex shrink-0 flex-row items-center">
                  {reviewIsActive && <div className="h-6 grow sm:hidden"/>}
                  {showIcons && <div className="sm:hidden">
                    <PostsItemIcons post={post} />
                  </div>}

                  {<div className="mr-2 hidden w-[18px] cursor-pointer opacity-50 max-sm:block">
                    {!resumeReading && <InteractionWrapper className="contents">
                      <PostActionsButton post={post} autoPlace />
                    </InteractionWrapper>}
                  </div>}

                  {!resumeReading && showCommentsIcon && <div className="ml-2">
                    <InteractionWrapper className="contents">
                      <PostsItemComments
                        small={false}
                        commentCount={commentCount}
                        onClick={toggleComments}
                        unreadComments={hasUnreadComments}
                        newPromotedComments={hasNewPromotedComments}
                      />
                    </InteractionWrapper>
                  </div>}

                  {getReviewPhase() === "NOMINATIONS" && <InteractionWrapper className="contents">
                    <PostsItemReviewVote post={post}/>
                  </InteractionWrapper>}

                  {postEligibleForReview(post) && postPassedNomination(post) && getReviewPhase() === "REVIEWS" && <span className="ml-2.5 max-sm:-mr-2">
                    <InteractionWrapper className="contents">
                      <ReviewPostButton post={post} year={REVIEW_YEAR+""} reviewMessage={<LWTooltip title={<div><div>What was good about this post? How it could be improved? Does it stand the test of time?</div><p><em>{post.reviewCount || "No"} review{post.reviewCount !== 1 && "s"}</em></p></div>} placement="top">
                      Review
                    </LWTooltip>}/>
                    </InteractionWrapper>
                  </span>}

                  {(showNominationCount || showReviewCount) && <LWTooltip title={reviewCountsTooltip} placement="top">

                    <PostsItem2MetaInfo className="w-[50px]">
                      {showNominationCount && <span>{post.nominationCount2019 || 0}</span>}
                      {/* TODO:(Review) still 2019 */}
                      {showReviewCount && <span>{" "}<span className="text-grey-400">{" "}•{" "}</span>{post.reviewCount2019 || <span className="text-grey-400">0</span>}</span>}
                    </PostsItem2MetaInfo>

                  </LWTooltip>}
                </div>
                {bookmark && <div className="relative mr-3 ml-1 h-[22px]">
                  <InteractionWrapper className="contents">
                    <BookmarkButton documentId={post._id} collectionName="Posts" initial={post.isBookmarked}/>
                  </InteractionWrapper>
                </div>}
                <div className="relative right-2.5 hidden cursor-pointer align-middle opacity-75 max-sm:inline-block">
                  {showDismissButton && <InteractionWrapper className="contents">
                    <DismissButton {...{showDismissButton, onDismiss}} />
                  </InteractionWrapper>}
                </div>

                {resumeReading &&
                  <div className={classNames(
                    "relative -ml-[60px] h-12 w-[146px] opacity-60",
                    // Negative margins that are the opposite of the padding around it, since
                    // the image extends into the padding.
                    "-my-3 max-sm:absolute max-sm:right-0 max-sm:bottom-0 max-sm:my-0 max-sm:h-full max-sm:overflow-hidden",
                    // Overlay a white-to-transparent gradient over the image
                    "after:absolute after:top-0 after:left-0 after:h-full after:w-full after:bg-[linear-gradient(to_right,var(--lw-background-color-panel-default)_0%,var(--lw-background-color-panel-translucent2)_60%,transparent_100%)]",
                  )}>
                    <img className="h-12 w-[146px] max-sm:h-full max-sm:w-auto"
                      src={`https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/c_fill,dpr_2.0,g_custom,h_96,q_auto,w_292/v1/${
                        resumeReading.sequence?.gridImageId
                          || resumeReading.collection?.gridImageId
                          || "sequences/vnyzzznenju0hzdv6pqb.jpg"
                      }`}
                    />
                  </div>
                }
              </PostsItemTooltipWrapper>
              <InteractionWrapper className="contents">
                <PostsItemTrailingButtons
                  {...{
                    post,
                    showTrailingButtons,
                    showMostValuableCheckbox,
                    showDismissButton,
                    showArchiveButton,
                    resumeReading,
                    onDismiss,
                    onArchive,
                  }}
                />
              </InteractionWrapper>
            </div>
          </TooltipGroup>

          <AnimatedCollapse expanded={renderComments}>
            <AnimatedExpansion expanded={renderComments && !condensedAndHiddenComments}>
              <div className={NEW_COMMENTS_SECTION_CLASSES}>
                <PostsItemNewCommentsWrapper
                  terms={commentTerms}
                  post={post}
                  treeOptions={{
                    highlightDate: maybeDate(post.lastVisitedAt ?? undefined),
                    condensed: condensedAndHiddenComments,
                  }}
                />
              </div>
            </AnimatedExpansion>
          </AnimatedCollapse>

          {renderDialogueMessages && <div className={NEW_COMMENTS_SECTION_CLASSES}>
            <PostsItemNewDialogueResponses postId={post._id} unreadCount={post.unreadDebateResponseCount} />
          </div>}
        </div>
        {showMostValuableCheckbox && <div className="ml-[5px]">
          <PostMostValuableCheckbox post={post} />
        </div>}
      </div>
    </AnalyticsContext>
  )
};

export default registerComponent('LWPostsItem', LWPostsItem, {
  hocs: [withErrorBoundary],
  areEqual: {
    terms: "deep",
  },
});
