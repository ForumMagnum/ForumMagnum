import React from 'react';
import { registerComponent } from '../../../lib/vulcan-lib/components';
import { AnalyticsContext } from "../../../lib/analyticsEvents";
import { extractVersionsFromSemver } from '../../../lib/editor/utils';
import classNames from 'classnames';
import { postGetLink, postGetLinkTarget, detectLinkpost, parseUnsafeUrl, postGetNarrationRecording, userCanListenToNarration, isPostAllowedGeneratedAudio } from '@/lib/collections/posts/helpers';
import type { AnnualReviewMarketInfo } from '@/lib/collections/posts/annualReviewMarkets';
import ReviewPillContainer from './BestOfLessWrong/ReviewPillContainer';
import PostsTopSequencesNav, { postsTopSequencesNavStyles } from './PostsTopSequencesNav';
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
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { useForumType } from '@/components/hooks/useForumType';
import { useCurrentUser } from '@/components/common/withUser';
import { getNarrationPlayerMediaQueries } from '@/components/narration/narrationPlayerLayout';
import { NARRATION_PLAYER_FLOATING_MARGIN } from '@/components/narration/narrationPlayerStyles';
import type { NarrationPlayerPeekButtonHandlers } from '@/components/narration/useNarrationPlayerPeek';
import { breakpoints } from '@/lib/breakpoints';

export const LW_POST_PAGE_PADDING = 110;

const styles = defineStyles('LWPostsPageHeader', (theme: ThemeType) => ({
  root: {
    paddingTop: LW_POST_PAGE_PADDING,
    marginBottom: 96,
    [breakpoints.down('xs')]: {
      paddingTop: 16,
      marginBottom: 38
    },
  },
  rootWithAudioPlayer: {
    [breakpoints.down('sm')]: {
      paddingTop: LW_POST_PAGE_PADDING - 48,
    },
    [breakpoints.down('xs')]: {
      paddingTop: 16,
    },
  },
  eventHeader: {
    marginBottom: 0,
  },
  authorAndSecondaryInfo: {
    display: 'flex',
    alignItems: 'baseline',
    columnGap: 20,
    fontSize: 16,
    flexWrap: 'wrap',
    color: theme.palette.text.dim3,
    marginTop: 12
  },
  authorInfo: {
    maxWidth: "calc(100% - 60px)",
    [breakpoints.down('xs')]: {
      width: "100%",
      marginBottom: 8,
      fontSize: theme.typography.body2.fontSize,
    },
  },
  feedName: {
    fontSize: theme.typography.body2.fontSize,
    [breakpoints.down('sm')]: {
      display: "none"
    }
  },
  desktopLinkpost: {
    [breakpoints.down('xs')]: {
      display: 'none',
    },
  },
  rootWithMobileLinkpost: {
    [breakpoints.down('xs')]: {
      marginBottom: 20,
    },
  },
  mobileLinkpost: {
    marginTop: 32,
    fontSize: 16,
    fontStyle: 'italic',
    color: theme.palette.text.dim3,
    [breakpoints.up('sm')]: {
      display: 'none',
    },
  },
  topRight: {
    position: 'absolute',
    right: 8, 
    top: -48,
    display: 'flex',
    [breakpoints.down('sm')]: {
      top: -16,
      marginTop: 8,
      marginBottom: 8
    },
    [breakpoints.down('xs')]: {
      display: 'none'
    }
  },
  // The narration player, on screens wide enough for it to go at the top
  // right rather than at the bottom of the screen, is sticky within this: a
  // strip down the right-hand edge of the page, from just below topRight
  // (which is positioned against the same ancestor, the grid that lays out the
  // page) to the end of the page.
  narrationPlayerStrip: {
    [getNarrationPlayerMediaQueries().topRight]: {
      position: 'absolute',
      top: 4,
      right: NARRATION_PLAYER_FLOATING_MARGIN,
      bottom: 0,
      zIndex: theme.zIndexes.narrationPlayer,
      pointerEvents: 'none',
    },
  },
  audioPlayerWrapper: {
    position: 'absolute',
    right: 8, 
    top: 15,
    display: 'flex',
    [breakpoints.down('sm')]: {
      position: 'relative',
      justifyContent: 'flex-end',
      marginLeft: 8,
      marginRight: -64,
    },
    [breakpoints.down('xs')]: {
      justifyContent: 'flex-start',
    },
  },
  sequenceNav: {
    marginBottom: 8,
    marginTop: -22
  },
  eventData: {
    marginTop: 48
  },
  titleSection: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  title: {
    [breakpoints.down('sm')]: {
      marginBottom: 10
    }
  },
  mobileHeaderVote: {
    textAlign: 'center',
    fontSize: 42,
    marginTop: -55,
    marginLeft: 12,
    [breakpoints.up("sm")]: {
      display: 'none'
    }
  },
  metadataItem: {
    marginTop: 8,
    marginBottom: 8
  },
  mobileButtons: {
    display: 'flex',
    alignItems: 'center',
    [breakpoints.up('sm')]: {
      display: 'none'
    }
  },
  audioToggle: {
    marginRight: 12,
    display: "flex",
    opacity: 0.75,
    "@media print": {
      display: "none",
    },
  },
  readTime: {
    marginRight: 20,
  },
  bestOfLessWrong: {
    marginBottom: 12,
    color: theme.palette.greyAlpha(.7),
  },
  splashPageTitle: {
    '&&': {
      fontSize: '6rem',
      marginRight: -100,
      [breakpoints.down('lg')]: {
        fontSize: '5rem',
        marginRight: -50,
      },
      [breakpoints.down('md')]: {
        fontSize: '4rem',
        marginRight: -25,
      },
      [breakpoints.down('xs')]: {
        fontSize: '3.75rem',
        marginRight: 0
      },
    },
  },
  splashPageTitleLong: {
    '&&': {
      fontSize: '5rem',
      marginRight: -100,
      [breakpoints.down('lg')]: {
        fontSize: '4.5rem',
        marginRight: -50,
      },
      [breakpoints.down('md')]: {
        fontSize: '4rem',
        marginRight: -25,
      },
      [breakpoints.down('xs')]: {
        fontSize: '3.5rem',
        marginRight: 0
      },
    },
  },
  splashPageTitleLonger: {
    '&&': {
      fontSize: '4.5rem',
      marginRight: -100,
      [breakpoints.down('lg')]: {
        fontSize: '4rem',
        marginRight: -50,
      },
      [breakpoints.down('md')]: {
        fontSize: '3.5rem',
        marginRight: -25,
      },
      [breakpoints.down('xs')]: {
        fontSize: '3.25rem',
        marginRight: 0
      },
    },
  },
  titleSectionWithSplashPageHeader: {
    marginBottom: 0,
  },
  rootWithSplashPageHeader: {
    "@media screen": {
      paddingTop: '44vh',
      [breakpoints.down('xs')]: {
        marginTop: '44vh',
        paddingTop: 0,
      },
    },
  }
}));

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
  const classes = useStyles(styles);
  const sequencesNavClasses = useStyles(postsTopSequencesNavStyles);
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

  const splashPageTitleClass = post.title.length > 60 ? classes.splashPageTitleLong : classes.splashPageTitle;

  const reviewYear = 'reviewWinner' in post && post.reviewWinner?.reviewYear;

  return <div className={classNames(classes.root, {[classes.eventHeader]: post.isEvent, [classes.rootWithAudioPlayer]: !!showEmbeddedPlayer && !hasNarrationPlayer}, {[classes.rootWithSplashPageHeader]: showSplashPageHeader, [classes.rootWithMobileLinkpost]: shouldShowLinkpostText})}>
    {post.group && <PostsGroupDetails post={post} documentId={post.group._id} />}
    <AnalyticsContext pageSectionContext="topSequenceNavigation">
      {('sequence' in post) && !!post.sequence && <div className={classes.sequenceNav}>
        <PostsTopSequencesNav post={post} blackText={showSplashPageHeader}/>
      </div>}
    </AnalyticsContext>
    {showSplashPageHeader && !('sequence' in post && !!post.sequence) && <Link to={`/bestoflesswrong?year=${reviewYear}&category=all`} className={classNames(sequencesNavClasses.title, classes.bestOfLessWrong)}>
      Best of LessWrong {reviewYear}
    </Link>}
    <div>
      <span className={classes.topRight}>
        <LWPostsPageHeaderTopRight post={post} toggleEmbeddedPlayer={toggleEmbeddedPlayer} showEmbeddedPlayer={showEmbeddedPlayer} audioTogglePeekHandlers={audioTogglePeekHandlers} annualReviewMarketInfo={annualReviewMarketInfo} />
      </span>
      {narrationPlayer && <div className={classes.narrationPlayerStrip}>{narrationPlayer}</div>}
      {!hasNarrationPlayer && <span className={classes.audioPlayerWrapper}>
        <PostsAudioPlayerWrapper showEmbeddedPlayer={!!showEmbeddedPlayer} post={post}/>
      </span>}
      {hasNarrationPlayer && isPostAllowedGeneratedAudio(post, forumType) && <T3NarrationRequester />}
    </div>
    <div className={classNames(classes.titleSection, {[classes.titleSectionWithSplashPageHeader]: showSplashPageHeader})}>
      <div className={classes.title}>
        <PostsPageTitle post={post} className={showSplashPageHeader ? splashPageTitleClass : undefined}/>
        <div className={classNames("type-content-numerals", classes.authorAndSecondaryInfo)}>
          <div className={classes.authorInfo}>
            <PostsAuthors post={post} />
          </div>
          {crosspostNode}
          {!post.isEvent && <div className={classes.metadataItem}>
            <PostsPageDate post={post} hasMajorRevision={hasMajorRevision} />
          </div>}
          {karma < 0 && <div className={classes.metadataItem}>{karma} karma</div>}
          {rssFeedSource && rssFeedSource.user &&
            <LWTooltip title={`Crossposted from ${feedLinkDomain}`} className={classes.feedName}>
              <a href={feedLink}>{rssFeedSource.nickname}</a>
            </LWTooltip>
          }
          <AlignmentCrosspostLink post={post} />
          {shouldShowLinkpostText && <LWTooltip title={<div>View the original at:<br/>{post.url}</div>} className={classes.desktopLinkpost}>
            {linkpostLink}
          </LWTooltip>}
          {post.isEvent && <GroupLinks document={post} noMargin />}
          <AddToCalendarButton post={post} label="Add to calendar" hideTooltip />
          <div className={classes.mobileButtons}>
            <div className={classes.readTime}>
              <ReadTime post={post} dialogueResponses={dialogueResponses} />
            </div>
            <LWCommentCount answerCount={answerCount} commentCount={post.commentCount} label={false} />
            <div className={classes.audioToggle}>
              <AudioToggle toggleEmbeddedPlayer={toggleEmbeddedPlayer} showEmbeddedPlayer={showEmbeddedPlayer} />
            </div>
            <PostActionsButton post={post} flip />
          </div>
        </div>
      </div>
      <div className={classes.mobileHeaderVote}>
        <PostsVote post={post} />
      </div>
    </div>
    {post.isEvent && <div className={classes.eventData}>
      <PostsPageEventData post={post}/>
    </div>}
    <SuspenseWrapper name="ReviewPillContainer">
      <ReviewPillContainer postId={post._id} />
    </SuspenseWrapper>
    {shouldShowLinkpostText && <div className={classNames("type-post", classes.mobileLinkpost)}>
      {linkpostLink}
    </div>}
  </div>
}

export default registerComponent('LWPostsPageHeader', LWPostsPageHeader, {
  areEqual: "auto"
});




