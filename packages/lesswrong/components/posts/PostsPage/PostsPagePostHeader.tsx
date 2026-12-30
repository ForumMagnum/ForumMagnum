import { useForumType } from '@/components/hooks/useForumType';
import React, { useMemo } from 'react';
import { getResponseCounts, parseUnsafeUrl, postGetAnswerCountStr, postGetCommentCountStr } from '../../../lib/collections/posts/helpers';
import { AnalyticsContext } from "../../../lib/analyticsEvents";
import { extractVersionsFromSemver } from '../../../lib/editor/utils';
import classNames from 'classnames';
import { isFriendlyUI } from '../../../themes/forumTheme';
import type { AnnualReviewMarketInfo } from '../../../lib/collections/posts/annualReviewMarkets';
import PostsPageTitle from "./PostsPageTitle";
import PostsAuthors from "./PostsAuthors";
import LWTooltip from "../../common/LWTooltip";
import PostsPageDate from "./PostsPageDate";
import CrosspostHeaderIcon from "./CrosspostHeaderIcon";
import PostActionsButton from "../../dropdowns/posts/PostActionsButton";
import PostsVote from "../../votes/PostsVote";
import PostsGroupDetails from "../PostsGroupDetails";
import PostsTopSequencesNav from "./PostsTopSequencesNav";
import PostsPageEventData from "./PostsPageEventData";
import FooterTagList from "../../tagging/FooterTagList";
import AddToCalendarButton from "../AddToCalendar/AddToCalendarButton";
import BookmarkButton from "../BookmarkButton";
import ForumIcon from "../../common/ForumIcon";
import GroupLinks from "../../localGroups/GroupLinks";
import SharePostButton from "../SharePostButton";
import AudioToggle from "./AudioToggle";
import ReadTime from "./ReadTime";
import { CommentsLink } from './CommentsLink';

/// PostsPagePostHeader: The metadata block at the top of a post page, with
/// title, author, voting, an actions menu, etc.
const PostsPagePostHeader = ({post, answers = [], dialogueResponses = [], showEmbeddedPlayer, toggleEmbeddedPlayer, hideMenu, hideTags, annualReviewMarketInfo}: {
  post: PostsWithNavigation|PostsWithNavigationAndRevision|PostsListWithVotes,
  answers?: CommentsList[],
  dialogueResponses?: readonly CommentsList[],
  showEmbeddedPlayer?: boolean,
  toggleEmbeddedPlayer?: () => void,
  hideMenu?: boolean,
  hideTags?: boolean,
  annualReviewMarketInfo?: AnnualReviewMarketInfo,
}) => {
  const { forumType } = useForumType();
  const hasMajorRevision = ('version' in post) && extractVersionsFromSemver(post.version).major > 1
  const rssFeedSource = ('feed' in post) ? post.feed : null;
  let feedLinkDomain;
  let feedLink;
  if (rssFeedSource?.url) {
    let feedLinkProtocol;
    ({ hostname: feedLinkDomain, protocol: feedLinkProtocol } = parseUnsafeUrl(rssFeedSource.url));
    feedLink = `${feedLinkProtocol}//${feedLinkDomain}`;
  }
  const crosspostNode = post.fmCrosspost?.isCrosspost && !post.fmCrosspost.hostedHere &&
    <CrosspostHeaderIcon post={post} />

  const {
    answerCount,
    commentCount,
  } = useMemo(() => getResponseCounts({ post, answers, forumType }), [post, answers, forumType]);

  const minimalSecondaryInfo = post.isEvent || (isFriendlyUI() && post.shortform);

  const answersNode = !post.question || minimalSecondaryInfo
    ? null
    : (
      <CommentsLink anchor="#answers" className="text-[15.08px] print:hidden">
        {postGetAnswerCountStr(answerCount)}
      </CommentsLink>
    );

  const addToCalendarNode = post.startTime && <div className="text-[15.08px] print:hidden">
    <AddToCalendarButton post={post} label="Add to calendar" hideTooltip />
  </div>

  const tripleDotMenuNode = !hideMenu &&
    <span className={classNames(
      "text-grey-500 hover:opacity-50 print:hidden",
      // this is needed for the EAF version of the icon
      "[&_svg]:text-inherit",
    )}>
      <AnalyticsContext pageElementContext="tripleDotMenu">
        <PostActionsButton post={post} includeBookmark flip={true}/>
      </AnalyticsContext>
    </span>

  // EA Forum splits the info into two sections, plus has the info in a different order
  const secondaryInfoNode = <div className="flex grow flex-wrap items-baseline justify-between gap-x-5 gap-y-2.5 max-md:justify-start">
      <div className="flex flex-wrap items-baseline gap-x-5">
        {!minimalSecondaryInfo &&
          <>
            <PostsPageDate post={post} hasMajorRevision={hasMajorRevision} />
            <ReadTime post={post} dialogueResponses={dialogueResponses} />
          </>
        }
        <AudioToggle toggleEmbeddedPlayer={toggleEmbeddedPlayer} showEmbeddedPlayer={showEmbeddedPlayer} />
        {post.isEvent && <GroupLinks document={post} noMargin />}
        {answersNode}
        {!post.shortform &&
          <LWTooltip title={postGetCommentCountStr(post, forumType, commentCount)}>
            <CommentsLink anchor="#comments" className="text-[15.08px] print:hidden">
              <ForumIcon icon="Comment" className="mr-px translate-y-[5px] text-[1.4em]" /> {commentCount}
            </CommentsLink>
          </LWTooltip>
        }
        {addToCalendarNode}
        {crosspostNode}
      </div>
      <div className="flex flex-none gap-x-5">
        <BookmarkButton documentId={post._id} collectionName="Posts" initial={post.isBookmarked} className="-mb-[5px] h-[22px] text-grey-600 hover:opacity-50" placement='bottom-start' />
        <SharePostButton post={post} />
        {tripleDotMenuNode}
      </div>
    </div>

  // TODO: If we are not the primary author of this post, but it was shared with
  // us as a draft, display a notice and a link to the collaborative editor.

  return <>
    {post.group && <PostsGroupDetails post={post} documentId={post.group._id} />}
    <AnalyticsContext pageSectionContext="topSequenceNavigation">
      {('sequence' in post) && <PostsTopSequencesNav post={post} />}
    </AnalyticsContext>
    <div className={classNames("relative flex items-center justify-between", post.isEvent ? "mb-0" : "mb-4")}>
      <div className="w-full">
        <PostsPageTitle post={post} />
        <div className="flex flex-wrap items-baseline gap-x-5 font-serif text-[1.4rem] text-grey-600">
          <div className="flex items-baseline gap-x-5">
            <div className="text-[18.2px]">
              <PostsAuthors post={post} />
            </div>
            {rssFeedSource && rssFeedSource.user &&
              <LWTooltip title={`Crossposted from ${feedLinkDomain}`} className="text-[15.08px] max-md:hidden">
                <a href={feedLink}>{rssFeedSource.nickname}</a>
              </LWTooltip>
            }
          </div>
          {secondaryInfoNode}
        </div>
      </div>
      {!post.shortform && <div className="relative text-center text-[42px] max-md:top-auto max-md:left-auto">
        <PostsVote post={post} />
      </div>}
    </div>
    <div className="mt-2 mb-4 flex justify-between max-md:flex-col">
      <div className="flex h-full flex-1 flex-row">
        {!post.shortform && !post.isEvent && !hideTags && 
        <AnalyticsContext pageSectionContext="tagHeader">
          <FooterTagList post={post} hideScore allowTruncate overrideMargins={true} annualReviewMarketInfo={annualReviewMarketInfo} />
        </AnalyticsContext>}
      </div>
    </div>
    {post.isEvent && <PostsPageEventData post={post}/>}
  </>
}

export default PostsPagePostHeader;

