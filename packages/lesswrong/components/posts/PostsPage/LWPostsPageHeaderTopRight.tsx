import React from 'react';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { getVotingSystemByName } from '@/lib/voting/getVotingSystem';
import classNames from 'classnames';
import type { AnnualReviewMarketInfo } from '@/lib/collections/posts/annualReviewMarkets';
import FooterTagList from "../../tagging/FooterTagList";
import LWPostsPageTopHeaderVote from "../../votes/LWPostsPageTopHeaderVote";
import AudioToggle from "./AudioToggle";
import PostActionsButton from "../../dropdowns/posts/PostActionsButton";
import type { NarrationPlayerPeekButtonHandlers } from '@/components/narration/useNarrationPlayerPeek';

export const LWPostsPageHeaderTopRight = ({post, toggleEmbeddedPlayer, showEmbeddedPlayer, audioTogglePeekHandlers, higherContrast, annualReviewMarketInfo}: {
  post: PostsWithNavigation|PostsWithNavigationAndRevision|PostsListWithVotes,
  toggleEmbeddedPlayer?: () => void,
  showEmbeddedPlayer?: boolean,
  audioTogglePeekHandlers?: NarrationPlayerPeekButtonHandlers|null,
  higherContrast?: boolean,
  annualReviewMarketInfo?: AnnualReviewMarketInfo
}) => {
  const votingSystem = getVotingSystemByName(post.votingSystem ?? 'default');

  return <div className={classNames(
    "flex flex-nowrap items-center gap-x-2 max-md:top-2 max-md:right-2",
    // Ensure this is above the side-items column, which extends to the top of
    // the page.
    "z-100",
    post.shortform && "mt-3 mr-2",
  )}>
      {!post.shortform && <AnalyticsContext pageSectionContext="tagHeader">
        <div className={classNames("my-3 max-sm:hidden", higherContrast ? "opacity-70" : "opacity-50")}>
          <FooterTagList post={post} hideScore useAltAddTagButton align="right" noBackground neverCoreStyling tagRight={false} annualReviewMarketInfo={annualReviewMarketInfo}/>
        </div>
      </AnalyticsContext>}
      {toggleEmbeddedPlayer && <div className={classNames(
        "flex print:hidden",
        higherContrast ? "opacity-70" : "opacity-55",
      )}>
        <AudioToggle toggleEmbeddedPlayer={toggleEmbeddedPlayer} showEmbeddedPlayer={showEmbeddedPlayer} peekHandlers={audioTogglePeekHandlers} />
      </div>}
      {!post.shortform && <div className="flex flex-row-reverse max-sm:hidden">
        <LWPostsPageTopHeaderVote post={post} votingSystem={votingSystem} /> 
      </div>}
      <PostActionsButton post={post} className="flex items-center opacity-30" flip />
  </div>;
}

export default LWPostsPageHeaderTopRight;


