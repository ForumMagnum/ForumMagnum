import React from 'react';
import { useForumType } from '@/components/hooks/useForumType';
import { Link } from '../../lib/reactRouterWrapper';
import { useCurrentUser } from '../common/withUser'
import {AnalyticsContext} from "../../lib/analyticsEvents";
import type { RecommendationsAlgorithm } from '../../lib/collections/users/recommendationSettings';
import classNames from 'classnames';
import moment from 'moment';
import { eligibleToNominate, getReviewPhase, getReviewTitle, ReviewYear, REVIEW_YEAR, getNominationPhaseEnd, getReviewPhaseEnd, getReviewStart, reviewPostPath, getVotingPhaseEnd, getNominationPhaseEndDisplay, getReviewPhaseEndDisplay, getVotingPhaseEndDisplay } from '../../lib/reviewUtils';
import { userIsAdmin } from '@/lib/vulcan-users/permissions';
import SectionTitle from "../common/SectionTitle";
import SettingsButton from "../icons/SettingsButton";
import LWTooltip from "../common/LWTooltip";
import PostsList2 from "../posts/PostsList2";
import ReviewProgressReviews from "./ReviewProgressReviews";
import ReviewProgressVoting from "./ReviewProgressVoting";
import ReviewProgressNominations from "./ReviewProgressNominations";
import ReviewOverviewTooltip from "./ReviewOverviewTooltip";
import { useCurrentTime } from '@/lib/utils/timeUtil';
import { safeForDarkMode } from '@/components/hooks/defineStyles';

const BLOCK_TEXT_CLASSES = "z-1 whitespace-nowrap text-inverted-background-text";
const PROGRESS_CLASSES = "relative mb-0.5 flex! justify-between p-1 hover:opacity-90 hover:shadow-[0_0_10px_--alpha(var(--lw-color-grey-alpha)/10%)]";
const ACTION_BUTTON_ROW_CLASSES = "flex items-center justify-end text-right";
const ACTION_BUTTON_SHAPE_CLASSES = "ml-2.5 inline-block rounded-sm px-2.5 py-[7px] text-center max-sm:ml-1.5 max-sm:px-[7px]";
const ACTION_BUTTON_CTA_CLASSES = "border border-primary-main bg-primary-main text-inverted-background-text";
const ACTION_BUTTON_CLASSES = "border border-grey-400 text-grey-600";

function isLastDay(now: Date, date: moment.Moment) {
  return date.diff(now) < (24 * 60 * 60 * 1000)
}

/**
 * Get the algorithm for review recommendations
 *
 * Needs to be a function so it gets rerun after a potential database setting
 * update that changes the review phase
 */
export function getReviewAlgorithm(): RecommendationsAlgorithm {
  const reviewPhase = getReviewPhase() || "NOMINATIONS"
  
  // Not sure why the type assertion at the end is necessary
  const reviewPhaseInfo = ({
    NOMINATIONS: {reviewNominations: REVIEW_YEAR},
    REVIEWS: {reviewReviews: REVIEW_YEAR},
    VOTING: {reviewReviews: REVIEW_YEAR},
  } as AnyBecauseTodo)[reviewPhase] as {reviewNominations: ReviewYear} | {reviewReviews: ReviewYear}
  return {
    method: "sample",
    count: 3,
    scoreOffset: 0,
    scoreExponent: 0,
    personalBlogpostModifier: 0,
    frontpageModifier: 0,
    curatedModifier: 0,
    includePersonal: true,
    includeMeta: true,
    ...reviewPhaseInfo,
    onlyUnread: false,
    excludeDefaultRecommendations: true
  }
}

const FrontpageReviewWidget = ({showFrontpageItems=true, reviewYear, className}: {showFrontpageItems?: boolean, reviewYear: ReviewYear, className?: string}) => {
  const { isAF } = useForumType();
  const currentUser = useCurrentUser();
  const now = useCurrentTime();

  const nominationStartDate = getReviewStart(reviewYear)
  const nominationEndDate = getNominationPhaseEnd(reviewYear)
  const reviewEndDate = getReviewPhaseEnd(reviewYear)
  const voteEndDate = getVotingPhaseEnd(reviewYear)

  const nominationEndDateDisplay = getNominationPhaseEndDisplay(reviewYear)
  const reviewEndDateDisplay = getReviewPhaseEndDisplay(reviewYear)
  const voteEndDateDisplay = getVotingPhaseEndDisplay(reviewYear)

  // These should be calculated at render
  const currentDate = moment(now)
  const activeRange = getReviewPhase(reviewYear)
  const isBeforeReviewPhase = activeRange === "NOMINATIONS"
  const isBeforeVotingPhase = activeRange === "REVIEWS" || activeRange === "NOMINATIONS"

  const nominationsTooltip = <div>
      <div>Cast initial votes for the {reviewYear} Review.</div>
      <ul>
        <li>Nominate a post by casting a <em>nomination vote</em>. Or, vote on an existing nominated post to help us prioritize it during the Review Phase.</li>
        <li>Any post from {reviewYear} can be nominated</li>
        <li>Any user registered before {reviewYear} can nominate posts for review</li>
        <li>Posts will need at least two positive votes to proceed to the Review Phase.</li>
      </ul>
      {activeRange === "NOMINATIONS" && <div><em>{nominationEndDate.fromNow()} remaining</em></div>}
    </div>

  const reviewTooltip = <>
      <div>Review posts for the {reviewYear} Review {isBeforeReviewPhase ? `(Opens ${nominationEndDate.format('MMM Do')})` : ''}</div>
      <ul>
        <li>Write reviews of posts nominated for the {reviewYear} Review</li>
        <li>Only posts with at least one review are eligible for the final vote</li>
      </ul>
      {activeRange === "REVIEWS" && <div><em>{reviewEndDate.fromNow()} remaining</em></div>}
    </>

  const voteTooltip = <>
      <div>Cast your final votes for the {reviewYear} Review. {isBeforeVotingPhase ? `(Opens ${reviewEndDate.format('MMM Do')})` : ''}</div>
      <ul>
        <li>Look over nominated posts and vote on them</li>
        <li>Any user registered before {reviewYear} can vote in the review</li>
        <li>The end result will be compiled into a canonical sequence</li>
      </ul>
      {activeRange === "REVIEWS" && <div><em>{voteEndDate.fromNow()} remaining</em></div>}
    </>

  if (!reviewPostPath) {
    // eslint-disable-next-line no-console
    console.error("No review announcement post path set")
  }

  const activeProgressColor = isAF ? safeForDarkMode("bg-[rgba(63,81,181,0.5)]") : safeForDarkMode("bg-[rgba(127,175,131,0.5)]");
  const progressBarClasses = classNames(
    "absolute top-0 left-0 h-full",
    isAF ? safeForDarkMode("bg-[#3f51b5]") : safeForDarkMode("bg-[rgba(127,175,131,0.7)]"),
  );

  const reviewTimeline = <div className="-mt-2 mb-1.5 flex type-content-numerals">
    <div className="mr-0.5 grow basis-0">
      <LWTooltip placement="bottom-start" title={nominationsTooltip} className={classNames(
        PROGRESS_CLASSES,
        activeRange === "NOMINATIONS" ? activeProgressColor : "bg-grey-alpha/14",
      )}>
        <div className={classNames(BLOCK_TEXT_CLASSES, "mr-2.5")}>Nomination Voting</div>
        <div className={classNames(BLOCK_TEXT_CLASSES, "max-md:hidden")}>{nominationEndDateDisplay.format('MMM Do')}</div>
        {activeRange === "NOMINATIONS" && <div
          className={progressBarClasses}
          style={{width: `${dateFraction(currentDate, nominationStartDate, nominationEndDate)}%`}}
        />}
      </LWTooltip>
    </div>
    <div className="mr-0.5 grow-2 basis-0">
      <LWTooltip placement="bottom-start" title={reviewTooltip} className={classNames(
        PROGRESS_CLASSES,
        activeRange === "REVIEWS" ? activeProgressColor : "bg-grey-alpha/14",
      )}>
        <div className={classNames(BLOCK_TEXT_CLASSES, "mr-2.5")}>Discussion</div>
        <div className={classNames(BLOCK_TEXT_CLASSES, "max-md:hidden")}>{reviewEndDateDisplay.format('MMM Do')}</div>
        {activeRange === "REVIEWS" && <div className={progressBarClasses} style={{width: `${dateFraction(currentDate, nominationEndDate, reviewEndDate)}%`}}/>}
      </LWTooltip>   
    </div>
    <div className="grow basis-0">
      <LWTooltip placement="bottom-start" title={voteTooltip} className={classNames(
        PROGRESS_CLASSES,
        activeRange === "VOTING" ? activeProgressColor : "bg-grey-alpha/14",
      )}>
        <div className={classNames(BLOCK_TEXT_CLASSES, "mr-2.5")}>Final Voting</div>
        <div className={classNames(BLOCK_TEXT_CLASSES, "max-md:hidden")}>{voteEndDateDisplay.format('MMM Do')}</div>
        {activeRange === "VOTING" && <div className={progressBarClasses} style={{width: `${dateFraction(currentDate, reviewEndDate, voteEndDate)}%`}}/>}
      </LWTooltip>
    </div>
  </div>


  const nominatePostsLink = `/nominatePosts/${reviewYear}`
  const nominationPhaseButtons = <div className={ACTION_BUTTON_ROW_CLASSES}>
    {currentUser && currentUser.karma >= 1000 && <span className="mr-0.5 max-sm:hidden">
      <ReviewProgressNominations reviewYear={REVIEW_YEAR}/>
    </span>}
    {showFrontpageItems && isLastDay(now, nominationEndDate) && <span className="mr-auto ml-1 text-left text-[14px] text-grey-500 type-content-numerals max-md:hidden">
      <div>{nominationEndDate.fromNow()} remaining to cast nomination votes</div>
      <div>(posts need two votes to proceed)</div>
    </span>}
    <LWTooltip className="shrink-0 grow-0" title={`Look over your favorite posts from ${reviewYear}, and nominate the ones that stand the tests of time.`}>
      <Link to={nominatePostsLink} className={classNames(ACTION_BUTTON_SHAPE_CLASSES, ACTION_BUTTON_CLASSES)}>
        Nominate Posts
      </Link>
    </LWTooltip>

    {showFrontpageItems && <LWTooltip className="shrink-0 grow-0" title={<div>
      <p>Reviews Dashboard</p>
      <ul>
        <li>View all posts with at least one nomination vote.</li>
        <li>Cast additional votes, to help prioritize posts during the Review Phase.</li>
        <li>Start writing reviews.</li>
      </ul>
      </div>}>
      <Link to={"/reviewVoting"} className={classNames(ACTION_BUTTON_SHAPE_CLASSES, ACTION_BUTTON_CTA_CLASSES)}>
        Vote on <span className="max-md:hidden">nominated</span> posts
      </Link>
    </LWTooltip>}
  </div>

  const reviewPhaseButtons = <div className={ACTION_BUTTON_ROW_CLASSES}>
    {currentUser && currentUser.karma >= 1000 && <span className="mr-0.5 max-sm:hidden">
      <ReviewProgressReviews reviewYear={reviewYear}/>
    </span>}
    <LWTooltip title="A detailed view of all nominated posts (sorted by Nomination Vote results)">
      <Link to={"/reviewVoting"} className={classNames(ACTION_BUTTON_SHAPE_CLASSES, ACTION_BUTTON_CLASSES)}>
        Advanced Review
      </Link>
    </LWTooltip>
    <LWTooltip title="Find a top unreviewed post, and review it">
      <Link to={`/quickReview/${reviewYear}`} className={classNames(
        ACTION_BUTTON_SHAPE_CLASSES,
        ACTION_BUTTON_CTA_CLASSES,
      )}>
        Quick Review
      </Link>
    </LWTooltip>
    {/* If there's less than 24 hours remaining, show the remaining time */}
    {isLastDay(now, reviewEndDate) && <span className="ml-3 text-[14px] text-grey-500 type-content-numerals">
      {reviewEndDate.fromNow()} remaining
    </span>}
  </div>

  const votingPhaseButtons = <div className={ACTION_BUTTON_ROW_CLASSES}>
    {currentUser && currentUser.karma >= 1000 && <span className="mr-0.5 max-sm:hidden">
      <ReviewProgressVoting reviewYear={REVIEW_YEAR}/>
    </span>}
    <LWTooltip title="A list of all reviews, with the top review-commenters ranked by total karma">
      <Link to={"/reviews"} className={classNames(ACTION_BUTTON_SHAPE_CLASSES, ACTION_BUTTON_CLASSES)}>
        Review Leaderboard
      </Link>
    </LWTooltip>
    <Link to={"/reviewVoting"} className={classNames(ACTION_BUTTON_SHAPE_CLASSES, ACTION_BUTTON_CTA_CLASSES)}>
      Cast Final Votes
    </Link>
    {/* If there's less than 24 hours remaining, show the remaining time */}
    {isLastDay(now, voteEndDate) && <span className="ml-3 text-[14px] text-grey-500 type-content-numerals">
      {voteEndDate.fromNow()} remaining
    </span>}  
  </div>

  const postList = <AnalyticsContext listContext={`frontpageReviewReviews`} reviewYear={`${reviewYear}`}>
    <PostsList2 
      itemsPerPage={10}
      terms={{
        view:"frontpageReviewWidget",
        reviewYear: reviewYear,
        limit: 3,
      }}
      alwaysShowLoadMore
    >
      {activeRange === "NOMINATIONS" && showFrontpageItems && eligibleToNominate(currentUser) && nominationPhaseButtons}  

      {activeRange === "REVIEWS" && showFrontpageItems && reviewPhaseButtons}

      {activeRange === "VOTING" && showFrontpageItems && eligibleToNominate(currentUser) && votingPhaseButtons}
    </PostsList2>
  </AnalyticsContext>

  return (
    <AnalyticsContext pageSectionContext="frontpageReviewWidget">
      <div className={className}>
        <SectionTitle rootClassName="mb-3 items-end" titleClassName="-mt-6! -mb-0.5 max-sm:-mt-4!"
          title={<LWTooltip title={<ReviewOverviewTooltip/>} placement="bottom-start">
            <Link to={"/reviewVoting"}>
              <h3 className="mb-0 font-serif text-[1.5rem] text-grey-600 normal-nums [font-variant:small-caps]">{getReviewTitle(reviewYear)}</h3>
              <h1 className="-mt-1 mb-0 text-[3rem]">
                {activeRange === "NOMINATIONS" && "Nomination Voting"}
                {activeRange === "REVIEWS" && "Discussion Phase"}
                {activeRange === "VOTING" && "Final Voting"}
              </h1>
            </Link>
          </LWTooltip>}
        >
          {showFrontpageItems && <LWTooltip title={<ReviewOverviewTooltip/>} className="max-md:hidden">
            <Link to={reviewPostPath || ""}>
              <SettingsButton showIcon={false} label={`What is this?`}/>
            </Link>
          </LWTooltip>}
          {!showFrontpageItems && userIsAdmin(currentUser) && <Link to={`/reviewAdmin/${reviewYear}`}><SettingsButton showIcon={false} label={`Admin Dashboard`}/></Link>}
        </SectionTitle>

        {reviewTimeline}

        {/* TODO: Improve logged out user experience */}

        {/* Post list */}
        {showFrontpageItems && postList}


      </div>
    </AnalyticsContext>
  )
}

/**
 * Given a moment datetime and a date range that contains it, return the fraction of the time through
 * the range which the date is, as a string from 0 to 100. Eg
 *    `dateFraction(2000-01-01, 2000-01-03, 2000-01-10)`
 * whould be ~30.
 *
 * If the date is outside the range, clips the result, returning 0 or 100.
 */
const dateFraction = (fractionDate: moment.Moment, startDate: moment.Moment, endDate: moment.Moment) => {
  if (fractionDate < startDate) return 0
  if (startDate >= endDate) {
    // eslint-disable-next-line no-console
    console.error(`In dateFraction: start and end dates are reversed`);
  }
  const result = (
    (fractionDate.unix() - startDate.unix())
    / (endDate.unix() - startDate.unix())
  ) * 100;
  if (result > 100) {
    // eslint-disable-next-line no-console
    console.error(`Out of range in dateFraction: ${fractionDate}, ${startDate}, ${endDate}`);
    return "100";
  }
  return result.toFixed(2)
}

export default FrontpageReviewWidget
