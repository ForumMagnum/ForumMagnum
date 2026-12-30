import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { useCurrentUser } from '../common/withUser'
import {AnalyticsContext} from "../../lib/analyticsEvents";
import { getReviewAlgorithm } from "./FrontpageReviewWidget";
import type { DefaultRecommendationsAlgorithm } from '../../lib/collections/users/recommendationSettings';
import SectionSubtitle from "../common/SectionSubtitle";
import SectionFooter from "../common/SectionFooter";
import RecommendationsList from "../recommendations/RecommendationsList";
import HoverPreviewLink from "../linkPreview/HoverPreviewLink";
import LWTooltip from "../common/LWTooltip";

const FrontpageVotingPhase = ({settings}: {
  settings: DefaultRecommendationsAlgorithm,
}) => {
  const currentUser = useCurrentUser();
  const reviewTooltip = <div>
    <div>The LessWrong community is reflecting on the best posts from 2018, in three phases</div>
    <ul>
      <li><em>Nomination</em> (Nov 21 – Dec 1st)</li>
      <li><em>Review</em> (Dec 2nd – Jan 19th)</li>
      <li><em>Voting</em> (Jan 7th – 19th)</li>
      <li>The LessWrong moderation team will incorporate that information, along with their judgment, into a "Best of 2018" book.</li>
    </ul>
    <div>(Currently this section shows 2018 posts with at least 2 nominations)</div>
  </div>

  if (settings.hideReview) return null

  return (
    <div>
      <LWTooltip placement="top-start" title={reviewTooltip}>
        <div>
          <SectionSubtitle >
            <Link to={"/reviews"}>
              2018 Review Voting Phase
            </Link>
            {(currentUser && currentUser.karma >= 1000) && <div className="mt-1.5 mb-1">
              <em>Deadline for voting, reviewing and editing posts is Jan 19th (<span className="text-primary-main">
                <HoverPreviewLink href="/posts/qXwmMkEBLL59NkvYR/the-lesswrong-2018-review">
                  {"learn more"}
                </HoverPreviewLink>
              </span>)</em>
            </div>}
          </SectionSubtitle>
        </div>
      </LWTooltip>
      <AnalyticsContext listContext={"Voting on the LW 2018 Review"} capturePostItemOnMount>
        <RecommendationsList algorithm={getReviewAlgorithm()} />
      </AnalyticsContext>
      <SectionFooter>
        <Link to={"/reviews"}>
          Reviews Dashboard
        </Link>
        {currentUser && <Link to={`/users/${currentUser.slug}/reviews`}>
          My Reviews
        </Link>}
        {(currentUser && currentUser.karma >= 1000) && <Link to={`/reviewVoting`} className="rounded-sm bg-primary-main px-3 py-1.5 text-[1rem] text-inverted-background-text uppercase opacity-70">
          Vote Ends Sunday
        </Link>}
      </SectionFooter>
    </div>
  )
}

export default FrontpageVotingPhase;


