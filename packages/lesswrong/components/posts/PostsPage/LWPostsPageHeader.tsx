import React from 'react';
import { registerComponent } from '../../../lib/vulcan-lib/components';
import { AnalyticsContext } from "../../../lib/analyticsEvents";
import { extractVersionsFromSemver } from '../../../lib/editor/utils';
import classNames from 'classnames';
import { postGetLink, postGetLinkTarget, detectLinkpost, parseUnsafeUrl, postGetNarrationRecording, userCanListenToNarration, isPostAllowedGeneratedAudio } from '@/lib/collections/posts/helpers';
import type { AnnualReviewMarketInfo } from '@/lib/collections/posts/annualReviewMarkets';
import ReviewPillContainer from './BestOfLessWrong/ReviewPillContainer';
import PostsTopSequencesNav from './PostsTopSequencesNav';
import { Link } from '@/lib/reactRouterWrapper';
import PostsPageTitle from "./PostsPageTitle";
import PostsAuthors from "./PostsAuthors";
import LWTooltip from "../../common/LWTooltip";
import PostsPageDate from "./PostsPageDate";
import CrosspostHeaderIcon from "./CrosspostHeaderIcon";
import PostsGroupDetails from "../PostsGroupDetails";
import PostsPageEventData from "./PostsPageEventData";
import AddToCalendarButton from "../AddToCalendar/AddToCalendarButton";
import GroupLinks from "../../localGroups/GroupLinks";
import LWPostsPageHeaderTopRight from "./LWPostsPageHeaderTopRight";
import PostsAudioPlayerWrapper from "./PostsAudioPlayerWrapper";
import { T3NarrationRequester } from "./T3AudioPlayer";
import PostsVote from "../../votes/PostsVote";
import AudioToggle from "./AudioToggle";
import PostActionsButton from "../../dropdowns/posts/PostActionsButton";
import AlignmentCrosspostLink from "../AlignmentCrosspostLink";
import ReadTime from "./ReadTime";
import LWCommentCount from "../TableOfContents/LWCommentCount";
import { SuspenseWrapper } from '@/components/common/SuspenseWrapper';
import { BOOKUI_LINKPOST_WORDCOUNT_THRESHOLD } from './constants';
import { useForumType } from '@/components/hooks/useForumType';
import { useCurrentUser } from '@/components/common/withUser';
import type { NarrationPlayerPeekButtonHandlers } from '@/components/narration/useNarrationPlayerPeek';

/// LWPostsPageHeader: The metadata block at the top of a post page, with
/// title, author, voting, an actions menu, etc.
const LWPostsPageHeader = ({post, karma, showEmbeddedPlayer, toggleEmbeddedPlayer, audioTogglePeekHandlers, narrationPlayer, dialogueResponses, answerCount, annualReviewMarketInfo, showSplashPageHeader}: {
  post: PostsWithNavigation|PostsWithNavigationAndRevision|PostsListWithVotes,
  karma: number,
  showEmbeddedPlayer?: boolean,
  toggleEmbeddedPlayer?: () => void,
  /** Given if the pointer being over the audio button shows the narration player */
  audioTogglePeekHandlers?: NarrationPlayerPeekButtonHandlers|null,
  /** The narration player, if it's showing */
  narrationPlayer?: React.ReactNode,
  dialogueResponses: readonly CommentsList[],
  answerCount?: number,
  annualReviewMarketInfo?: AnnualReviewMarketInfo,
  showSplashPageHeader?: boolean
}) => {
  const currentUser = useCurrentUser();
  const { forumType } = useForumType();
  const rssFeedSource = ('feed' in post) ? post.feed : null;
  let feedLinkDomain;
  let feedLink;
  if (rssFeedSource?.url) {
    let feedLinkProtocol;
    ({ hostname: feedLinkDomain, protocol: feedLinkProtocol } = parseUnsafeUrl(rssFeedSource.url));
    feedLink = `${feedLinkProtocol}//${feedLinkDomain}`;
  }

  const hasMajorRevision = ('version' in post) && extractVersionsFromSemver(post.version).major > 1
  const hasNarrationPlayer = userCanListenToNarration(currentUser, post, !!postGetNarrationRecording(post), forumType);

  const crosspostNode = post.fmCrosspost?.isCrosspost && !post.fmCrosspost.hostedHere &&
    <CrosspostHeaderIcon post={post} />
  
  // TODO: If we are not the primary author of this post, but it was shared with
  // us as a draft, display a notice and a link to the collaborative editor.

  const { isLinkpost, linkpostDomain } = detectLinkpost(post, feedLinkDomain);
  const shouldShowLinkpostText = isLinkpost && linkpostDomain && (post.contentsExcerpt?.wordCount ?? 0) >= BOOKUI_LINKPOST_WORDCOUNT_THRESHOLD;
  const linkpostLink = <a href={postGetLink(post)} target={postGetLinkTarget(post)}>
    Linkpost for {linkpostDomain}
  </a>;

  const splashPageTitleClass = post.title.length > 60 ? "-mr-[100px] text-[5rem]! max-xl:-mr-[50px] max-xl:text-[4.5rem]! max-lg:-mr-[25px] max-lg:text-[4rem]! max-sm:mr-0 max-sm:text-[3.5rem]!" : "-mr-[100px] text-[6rem]! max-xl:-mr-[50px] max-xl:text-[5rem]! max-lg:-mr-[25px] max-lg:text-[4rem]! max-sm:mr-0 max-sm:text-[3.75rem]!";

  const reviewYear = 'reviewWinner' in post && post.reviewWinner?.reviewYear;

  return <div className={classNames(
    "pt-[110px] max-sm:pt-4",
    post.isEvent ? "mb-0" : "mb-24",
    !post.isEvent && !shouldShowLinkpostText && "max-sm:mb-[38px]",
    !!showEmbeddedPlayer && !hasNarrationPlayer && "max-md:pt-[62px]",
    showSplashPageHeader && "not-print:pt-[44vh]! not-print:max-sm:mt-[44vh] not-print:max-sm:pt-0!",
    shouldShowLinkpostText && "max-sm:mb-5",
  )}>
    {post.group && <PostsGroupDetails post={post} documentId={post.group._id} />}
    <AnalyticsContext pageSectionContext="topSequenceNavigation">
      {('sequence' in post) && !!post.sequence && <div className="-mt-[22px] mb-2">
        <PostsTopSequencesNav post={post} blackText={showSplashPageHeader}/>
      </div>}
    </AnalyticsContext>
    {showSplashPageHeader && !('sequence' in post && !!post.sequence) && <Link to={`/bestoflesswrong?year=${reviewYear}&category=all`} className="mb-3 inline-block align-[-webkit-baseline-middle] font-serif text-[22px] leading-6 text-grey-alpha/70 type-small-caps">
      Best of LessWrong {reviewYear}
    </Link>}
    <div>
      <span className="absolute -top-12 right-2 flex max-md:-top-4 max-md:my-2 max-sm:hidden">
        <LWPostsPageHeaderTopRight post={post} toggleEmbeddedPlayer={toggleEmbeddedPlayer} showEmbeddedPlayer={showEmbeddedPlayer} audioTogglePeekHandlers={audioTogglePeekHandlers} annualReviewMarketInfo={annualReviewMarketInfo} />
      </span>
      {narrationPlayer && <div
        // The narration player, on screens wide enough for it to go at the top
        // right rather than at the bottom of the screen, is sticky within this: a
        // strip down the right-hand edge of the page, from just below the icons
        // above (which are positioned against the same ancestor, the grid that
        // lays out the page) to the end of the page.
        className="lg:pointer-events-none lg:absolute lg:top-1 lg:right-3 lg:bottom-0 lg:z-narration-player"
      >{narrationPlayer}</div>}
      {!hasNarrationPlayer && <span className="absolute top-[15px] right-2 flex max-md:relative max-md:-mr-16 max-md:ml-2 max-md:justify-end max-sm:justify-start">
        <PostsAudioPlayerWrapper showEmbeddedPlayer={!!showEmbeddedPlayer} post={post}/>
      </span>}
      {hasNarrationPlayer && isPostAllowedGeneratedAudio(post, forumType) && <T3NarrationRequester />}
    </div>
    <div className={classNames("flex items-center justify-between", showSplashPageHeader && "mb-0")}>
      <div className="max-md:mb-2.5">
        <PostsPageTitle post={post} className={showSplashPageHeader ? splashPageTitleClass : undefined}/>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-5 text-[16px] text-grey-600 type-content-numerals">
          <div className="max-w-[calc(100%_-_60px)] max-sm:mb-2 max-sm:w-full max-sm:text-[15.08px]">
            <PostsAuthors post={post} />
          </div>
          {crosspostNode}
          {!post.isEvent && <div className="my-2">
            <PostsPageDate post={post} hasMajorRevision={hasMajorRevision} />
          </div>}
          {karma < 0 && <div className="my-2">{karma} karma</div>}
          {rssFeedSource && rssFeedSource.user &&
            <LWTooltip title={`Crossposted from ${feedLinkDomain}`} className="text-[15.08px] max-md:hidden">
              <a href={feedLink}>{rssFeedSource.nickname}</a>
            </LWTooltip>
          }
          <AlignmentCrosspostLink post={post} />
          {shouldShowLinkpostText && <LWTooltip title={<div>View the original at:<br/>{post.url}</div>} className="max-sm:hidden">
            {linkpostLink}
          </LWTooltip>}
          {post.isEvent && <GroupLinks document={post} noMargin />}
          <AddToCalendarButton post={post} label="Add to calendar" hideTooltip />
          <div className="flex items-center sm:hidden">
            <div className="mr-5">
              <ReadTime post={post} dialogueResponses={dialogueResponses} />
            </div>
            <LWCommentCount answerCount={answerCount} commentCount={post.commentCount} label={false} />
            <div className="mr-3 flex opacity-75 print:hidden">
              <AudioToggle toggleEmbeddedPlayer={toggleEmbeddedPlayer} showEmbeddedPlayer={showEmbeddedPlayer} />
            </div>
            <PostActionsButton post={post} flip />
          </div>
        </div>
      </div>
      <div className="-mt-[55px] ml-3 text-center text-[42px] sm:hidden">
        <PostsVote post={post} />
      </div>
    </div>
    {post.isEvent && <div className="mt-12">
      <PostsPageEventData post={post}/>
    </div>}
    <SuspenseWrapper name="ReviewPillContainer">
      <ReviewPillContainer postId={post._id} />
    </SuspenseWrapper>
    {shouldShowLinkpostText && <div className="mt-8 type-post text-[16px] text-grey-600 italic sm:hidden">
      {linkpostLink}
    </div>}
  </div>
}

export default registerComponent('LWPostsPageHeader', LWPostsPageHeader, {
  areEqual: "auto"
});
