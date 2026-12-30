import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { ReviewPhase, reviewPostPath, ReviewYear } from '../../lib/reviewUtils';
import { Card } from "@/components/widgets/Paper";
import ReviewProgressNominations from "./ReviewProgressNominations";
import ReviewProgressReviews from "./ReviewProgressReviews";
import ContentStyles from "../common/ContentStyles";
import LWTooltip from "../common/LWTooltip";
import ReviewProgressVoting from "./ReviewProgressVoting";

const ROOT_CLASSES = "bg-panel-default px-4 py-1.5 shadow-default max-md:hidden [&_p]:my-[0.6em]!";

export const ReviewPhaseInformation = ({reviewYear, reviewPhase}: {
  reviewYear: ReviewYear,
  reviewPhase: ReviewPhase
}) => {
  if (reviewPhase === "REVIEWS") {
    return <ContentStyles contentType="comment" className={ROOT_CLASSES}>
      <p>Posts need at least 1 review to enter the Final Voting Phase</p>
      <p>If you write 3 reviews, you've done your civic duty.</p>
      <p>Reviews with 10+ karma will appear on the Best of LessWrong page.</p>
      <p><em>Moderators will upvote reviews that share novel information, such as specific flaws that hadn't been mentioned before, or specific ways the post has proven valuable.</em></p>
      <ReviewProgressReviews reviewYear={reviewYear} />
      <p>
        <Link to={reviewPostPath}>Learn more</Link>
      </p>
    </ContentStyles>;
  }

  if (reviewPhase === "VOTING") {
    return <ContentStyles contentType="comment" className={ROOT_CLASSES}>
      <p><b>Final Voting Phase</b></p>
      <p>Posts with at least one review are eligible for final voting.</p>
      <p>Vote for posts that have stood the tests of time as particularly important.</p>
      <p>
        <ReviewProgressVoting reviewYear={reviewYear} />
      </p>
      <p>
        <Link to={reviewPostPath}>Learn more</Link>
      </p>
    </ContentStyles>
  }

  if (reviewPhase === "NOMINATIONS") {
    return <ContentStyles contentType="comment" className={ROOT_CLASSES}>
      <p>Cast <em>Nomination Votes</em> on posts that represent important intellectual progress.</p>
      <p>Posts need 2+ votes to proceed.</p>
      <p><b><em>The Ask</em>: Spend ~30 minutes nominating, and write 2 short reviews about posts you found valuable.</b></p>
      <p>
        <ReviewProgressNominations reviewYear={reviewYear} /> 
      </p>
      <p>
        <Link to={reviewPostPath}>Learn more</Link>
      </p>
    </ContentStyles>
  }
  return <ContentStyles contentType="comment" className={ROOT_CLASSES}>
    The {reviewYear} Review is complete.
  </ContentStyles>
}

const FaqCard = ({linkText, children}: {
  linkText: React.ReactNode,
  children: React.ReactNode,
}) => {
  return <LWTooltip tooltip={false} clickable title={
    <Card className="w-[400px] p-4">
      <ContentStyles contentType="comment">
        {children}
      </ContentStyles>
    </Card>}
  >
    {linkText}
  </LWTooltip>
}

export default ReviewPhaseInformation;


