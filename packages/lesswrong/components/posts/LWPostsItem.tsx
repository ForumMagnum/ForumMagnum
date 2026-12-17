import { useForumType } from '@/components/hooks/useForumType';
import { registerComponent } from '../../lib/vulcan-lib/components';
import React, { useRef } from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { sequenceGetPageUrl } from "../../lib/collections/sequences/helpers";
import { collectionGetPageUrl } from "../../lib/collections/collections/helpers";
import withErrorBoundary from '../common/withErrorBoundary';
import classNames from 'classnames';
import { NEW_COMMENT_MARGIN_BOTTOM } from '../comments/constants';
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { cloudinaryCloudName } from '@/lib/instanceSettings';
import { getReviewPhase, postEligibleForReview, postPassedNomination, REVIEW_YEAR } from '../../lib/reviewUtils';
import { PostsItemConfig, usePostsItem } from './usePostsItem';
import PostsItemTrailingButtons, { MENU_WIDTH, DismissButton, type PostsItemTrailingButtonsStyles } from './PostsItemTrailingButtons';
import DebateIcon from '@/lib/vendor/@material-ui/icons/src/Forum';
import { highlightMarket } from '@/lib/collections/posts/annualReviewMarkets';
import PostsItemTagRelevance from "../tagging/PostsItemTagRelevance";
import EventVicinity from "../localGroups/EventVicinity";
import PostsItemComments from "./PostsItemComments";
import KarmaDisplay from "../common/KarmaDisplay";
import PostsTitle, { undimReadTitleOnHover } from "./PostsTitle";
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
import { defineStyles, useStyles } from '../hooks/useStyles';
import AnimatedExpansion from '../common/AnimatedExpansion';
import AnimatedCollapse from '../common/AnimatedCollapse';
import { InteractionWrapper, useClickableCell } from '../common/useClickableCell';
import { TooltipGroup } from '../common/TooltipGroup';
import PostsItemTooltipTray, { postsItemTooltipPlacements } from './PostsItemTooltipTray';
import { breakpoints } from '@/lib/breakpoints';
import { getClassName } from '@/lib/jssStyles';

export const KARMA_WIDTH = 32;

export const postsItemBackgroundStyles = (theme: ThemeType) => ({
  background: theme.palette.panelBackground.default,
  ...(theme.dark && {
    background: theme.palette.panelBackground.bannerAdTranslucent,
    backdropFilter: theme.palette.filters.bannerAdBlur,
    ...isIfAnyoneBuildsItFrontPage({
      background: theme.palette.panelBackground.bannerAdTranslucentDeep,
    })
  })
});

export const styles = defineStyles("LWPostsItem", (theme: ThemeType) => ({
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    
    // On the If Anyone Builds It front page, replace the 2px bottom border
    // with a rectangular element with a blur, so the background can show
    // through.
    // This breaks the layout on Sequence pages (where the component is already
    // a horizontal flexbox)
    ...isIfAnyoneBuildsItFrontPage({
      flexDirection: "column",
      '&::after': {
        height: 2,
        content: '""',
        width: '100%',
        backdropFilter: theme.palette.filters.bannerAdBlur,
      },
    }),
  },
  root: {
    position: "relative",
    minWidth: 0,
    [breakpoints.down('xs')]: {
      width: "100%"
    },
    [`&:hover .${getClassName<PostsItemTrailingButtonsStyles>("PostsItemTrailingButtons", "actions")}`]: {
      opacity: .2,
    },
    [`&:hover .${getClassName<PostsItemTrailingButtonsStyles>("PostsItemTrailingButtons", "archiveButton")}`]: {
      opacity: .2,
    }
  },
  background: {
    width: "100%",
    ...postsItemBackgroundStyles(theme),
  },
  checkboxWidth: {
    width: "calc(100% - 24px)"
  },
  translucentBackground: {
    width: "100%",
    background: theme.palette.panelBackground.translucent,
    backdropFilter: "blur(1px)"
  },
  metadataRow: {
    // Anchor the trailing buttons to the post row, excluding expanded comments.
    position: "relative",
  },
  interaction: {
    display: "contents",
  },
  postsItem: {
    display: "flex",
    position: "relative",
    padding: 10,
    paddingLeft: 6,
    alignItems: "center",
    flexWrap: "nowrap",
    cursor: "pointer",
    ...undimReadTitleOnHover(theme),
    [breakpoints.down('xs')]: {
      flexWrap: "wrap",
      paddingTop: 8,
      paddingBottom: 8,
      paddingLeft: 5
    },
  },
  withGrayHover: {
    '&:hover': {
      backgroundColor: `light-dark(${theme.palette.panelBackground.postsItemHover},${theme.palette.panelBackground.bannerAdTranslucentHeavy})`,
    },
  },
  hasSmallSubtitle: {
    '&&': {
      top: -5,
    }
  },
  hasSequenceImage: {
    paddingRight: 0,
  },
  bottomBorder: {
    borderBottom: theme.palette.border.itemSeparatorBottom,
    ...isIfAnyoneBuildsItFrontPage({
      borderBottom: "none",
    }),
  },
  commentsBackground: {
    backgroundColor: theme.palette.panelBackground.postsItemExpandedComments,
    [breakpoints.down('xs')]: {
      paddingLeft: 4,
      paddingRight: 4
    }
  },
  karma: {
    width: KARMA_WIDTH,
    marginRight: 4,
    [breakpoints.down('xs')]:{
      width: "unset",
      justifyContent: "flex-start",
      marginLeft: 2,
      marginRight: 8
    }
  },
  karmaPredictedReviewWinner: {
    color: theme.palette.review.winner
  },
  title: {
    minHeight: 26,
    flex: 1500,
    maxWidth: "fit-content",
    overflow: "hidden",
    textOverflow: "ellipsis",
    marginRight: 12,
    [breakpoints.up('sm')]: {
      position: "relative",
      top: 3,
    },
    [breakpoints.down('xs')]: {
      order:-1,
      height: "unset",
      maxWidth: "unset",
      width: "100%",
      paddingRight: 8,
      flex: "unset",
    },
    '& a:hover, & a:active': {
      opacity: 1,
    },
  },
  spacer: {
    flex: 1,
    [breakpoints.down('xs')]: {
      display: "none"
    },
  },
  author: {
    '&&': {
      flex: 1000,
    },
    justifyContent: "flex",
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis", // I'm not sure this line worked properly?
    marginRight: 12,
    zIndex: theme.zIndexes.postItemAuthor,
    flex: 1000,
    maxWidth: "fit-content",
    ...isIfAnyoneBuildsItFrontPage({
      color: theme.palette.text.bannerAdDim,
    }),
    [breakpoints.down('xs')]: {
      justifyContent: "flex-end",
      width: "unset",
      marginLeft: 0,
      flex: "unset"
    },
    '& a:hover, & a:active': {
      opacity: 1,
    },
  },
  event: {
    maxWidth: 250,
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis", // I'm not sure this line worked properly?
    marginRight: 12,
    [breakpoints.down('xs')]: {
      width: "unset",
      marginLeft: 0,
    }
  },
  newCommentsSection: {
    width: "100%",
    paddingLeft: 16,
    paddingRight: 16,
    paddingTop: 8,
    cursor: "pointer",
    marginBottom: NEW_COMMENT_MARGIN_BOTTOM,
    [breakpoints.down('xs')]: {
      padding: 0,
    }
  },
  actions: {
    opacity: 0,
    display: "flex",
    position: "absolute",
    top: 0,
    right: -MENU_WIDTH - 6,
    width: MENU_WIDTH,
    height: "100%",
    cursor: "pointer",
    alignItems: "center",
    justifyContent: "center",
    [breakpoints.down('sm')]: {
      display: "none"
    }
  },
  archiveButton: {
    opacity: 0,
    display: "flex",
    position: "absolute",
    top: 1,
    right: -3*MENU_WIDTH,
    width: MENU_WIDTH,
    height: "100%",
    cursor: "pointer",
    alignItems: "center",
    justifyContent: "center",
    [breakpoints.down('sm')]: {
      display: "none"
    }
  },
  mobileSecondRowSpacer: {
    [breakpoints.up('sm')]: {
      display: "none",
    },
    flexGrow: 1,
    height: 24,
  },
  mobileActions: {
    cursor: "pointer",
    width: MENU_WIDTH,
    opacity: .5,
    marginRight: 8,
    display: "none",
    [breakpoints.down('xs')]: {
      display: "block"
    }
  },
  mobileIcons: {
    [breakpoints.up('sm')]: {
      display: "none"
    }
  },
  mobileDismissButton: {
    display: "none",
    opacity: 0.75,
    verticalAlign: "middle",
    position: "relative",
    cursor: "pointer",
    right: 10,
    [breakpoints.down('xs')]: {
      display: "inline-block"
    }
  },
  subtitle: {
    color: theme.palette.grey[700],
    fontFamily: theme.typography.commentStyle.fontFamily,

    [breakpoints.up('sm')]: {
      position: "absolute",
      left: 42,
      bottom: 5,
      zIndex: theme.zIndexes.nextUnread,
    },
    [breakpoints.down('xs')]: {
      order: -1,
      width: "100%",
      marginTop: -2,
      marginBottom: 3,
      marginLeft: 1,
    },
    "& a": {
      color: theme.palette.primary.main,
    },
  },
  sequenceImage: {
    position: "relative",
    marginLeft: -60,
    opacity: 0.6,
    height: 48,
    width: 146,

    // Negative margins that are the opposite of the padding on postsItem, since
    // the image extends into the padding.
    marginTop: -12,
    marginBottom: -12,
    [breakpoints.down('xs')]: {
      marginTop: 0,
      marginBottom: 0,
      position: "absolute",
      overflow: 'hidden',
      right: 0,
      bottom: 0,
      height: "100%",
    },

    // Overlay a white-to-transparent gradient over the image
    "&:after": {
      content: "''",
      position: "absolute",
      width: "100%",
      height: "100%",
      left: 0,
      top: 0,
      background: `linear-gradient(to right, ${theme.palette.panelBackground.default} 0%, ${theme.palette.panelBackground.translucent2} 60%, transparent 100%)`,
    }
  },
  sequenceImageImg: {
    height: 48,
    width: 146,
    [breakpoints.down('xs')]: {
      height: "100%",
      width: 'auto'
    },
  },
  reviewCounts: {
    width: 50
  },
  noReviews: {
    color: theme.palette.grey[400]
  },
  dense: {
    paddingTop: 7,
    paddingBottom:8
  },
  withRelevanceVoting: {
      marginLeft: 28
  },
  bookmark: {
    marginLeft: 4,
    marginRight: 12,
    position: "relative",
    height: 22,
  },
  isRead: {
    ...isIfAnyoneBuildsItFrontPage({
      background: theme.palette.panelBackground.bannerAdTranslucent,
      backdropFilter: theme.palette.filters.bannerAdBlur,
    }),
  },
  checkbox: {
    marginRight: 10
  },
  mostValuableCheckbox: {
    marginLeft: 5
  },
  commentsIcon: {
    marginLeft: 8
  },
  reviewPostButton: {
    marginLeft: 10,
    [breakpoints.down('xs')]: {
      marginRight: -8,
    }
  },
  unreadDebateResponsesIcon: {
    height: 14,
    position: 'relative',
    top: 2,
    color: theme.palette.primary.main
  },
  unreadDebateResponseCount: {
    paddingLeft: 4,
    color: theme.palette.primary.main
  }, 
  unreadDebateResponseContainer: {
    cursor: 'pointer',
    '&:hover': {
      opacity: 0.5
    }
  },
  rsvps: {
    position: "relative",
    top: 2,
    [breakpoints.down('xs')]: {
      marginRight: 16,
    },
  },
  rsvpCount: {
    position: "relative",
    top: -2,
    fontSize: "1rem",
    fontWeight: 300,
    color: theme.palette.greyAlpha(0.9),
  },
  afterSpacerWrap: {
    [breakpoints.down('xs')]: {
      flexBasis: '100%',
    },
  },
  tertiaryRow: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    marginLeft: "auto",
    flexShrink: 0,
  },
}), { stylePriority: 1 });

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

  const classes = useStyles(styles);
  const rowRef = useRef<HTMLDivElement>(null);
  const { onClick: navigateToPost } = useClickableCell({href: postLink, ignoreLinks: true});

  const reviewCountsTooltip = `${post.nominationCount2019 || 0} nomination${(post.nominationCount2019 === 1) ? "" :"s"} / ${post.reviewCount2019 || 0} review${(post.nominationCount2019 === 1) ? "" :"s"}`

  const reviewIsActive = getReviewPhase() === "REVIEWS" || getReviewPhase() === "NOMINATIONS" || getReviewPhase() === "VOTING";

  return (
    <AnalyticsContext {...analyticsProps}>
      <div className={classes.row}>
        {showReadCheckbox && <div className={classes.checkbox}>
          <PostReadCheckbox post={post} width={14} />
        </div>}
        <div className={classNames(
          classes.root,
          className,
          {
            [classes.background]: !translucentBackground,
            [classes.checkboxWidth]: showReadCheckbox,
            [classes.translucentBackground]: translucentBackground,
            [classes.bottomBorder]: showBottomBorder,
            [classes.commentsBackground]: renderComments,
            [classes.isRead]: isRead && !showReadCheckbox  // readCheckbox and post-title read-status don't aesthetically match
          })}
        >
          <TooltipGroup anchorRef={rowRef} tray={<PostsItemTooltipTray />}>
            <div ref={rowRef} className={classes.metadataRow} onClick={navigateToPost}>
              <PostsItemTooltipWrapper
                post={post}
                placement={postsItemTooltipPlacements.post}
                className={classNames(
                  classes.postsItem,
                  classes.withGrayHover, {
                    [classes.dense]: dense,
                    [classes.withRelevanceVoting]: !!tagRel,
                    [classes.hasSequenceImage]: !!resumeReading,
                  }
                )}
              >
                {tagRel && <InteractionWrapper className={classes.interaction}>
                  <PostsItemTagRelevance tagRel={tagRel} />
                </InteractionWrapper>}
                {showKarma && <PostsItem2MetaInfo className={classNames(
                  classes.karma, {
                    [classes.karmaPredictedReviewWinner]: highlightMarket(annualReviewMarketInfo, forumType)
                  })}>
                  {post.isEvent
                    ? <InteractionWrapper className={classes.interaction}><AddToCalendarButton post={post} /></InteractionWrapper>
                    : <KarmaDisplay document={post} placement={postsItemTooltipPlacements.karma} />
                  }
                </PostsItem2MetaInfo>}

                <span className={classNames(classes.title, {[classes.hasSmallSubtitle]: !!resumeReading})}>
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
                  <div className={classes.subtitle}>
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

                {post.isEvent && !post.onlineEvent && <PostsItem2MetaInfo className={classes.event}>
                  <EventVicinity post={post} />
                </PostsItem2MetaInfo>}
                {/* space in-between title and author if there is width remaining */}
                <span className={classes.spacer} />

                {isLW && post.isEvent && post.rsvpCounts?.yes>=5 && <PostsItem2MetaInfo className={classes.rsvps}>
                  {post.rsvpCounts?.yes && <>
                    <ResponseIcon response="yes"/>
                    <span className={classes.rsvpCount}>{post.rsvpCounts.yes}</span>
                  </>}
                  {post.rsvpCounts?.maybe && <>
                    <ResponseIcon response="maybe"/>
                    <span className={classes.rsvpCount}>{post.rsvpCounts.maybe}</span>
                  </>}
                </PostsItem2MetaInfo>}

                {showAuthor && <PostsItem2MetaInfo className={classes.author}>
                  <InteractionWrapper className={classes.interaction}>
                    <PostsUserAndCoauthors post={post} abbreviateIfLong={true} newPromotedComments={hasNewPromotedComments} tooltipPlacement={postsItemTooltipPlacements.user}/>
                  </InteractionWrapper>
                </PostsItem2MetaInfo>}

                {!!post.unreadDebateResponseCount && <PostsItem2MetaInfo className={classes.unreadDebateResponseContainer}>
                  <InteractionWrapper className={classes.interaction}>
                    <div className={classes.unreadDebateResponseCount} onClick={!!post.collabEditorDialogue ? toggleDialogueMessages : toggleComments}>
                      <DebateIcon className={classes.unreadDebateResponsesIcon}/>
                      {post.unreadDebateResponseCount}
                    </div>
                  </InteractionWrapper>
                </PostsItem2MetaInfo>}

                {showDate && <PostsItemDate post={post} useCuratedDate={useCuratedDate} emphasizeIfNew={emphasizeIfNew} tooltipPlacement={postsItemTooltipPlacements.date} />}

                <div className={classes.mobileSecondRowSpacer}/>
                <div className={classes.tertiaryRow}>
                  {reviewIsActive && <div className={classes.mobileSecondRowSpacer}/>}
                  {showIcons && <div className={classes.mobileIcons}>
                    <PostsItemIcons post={post} />
                  </div>}

                  {<div className={classes.mobileActions}>
                    {!resumeReading && <InteractionWrapper className={classes.interaction}>
                      <PostActionsButton post={post} autoPlace />
                    </InteractionWrapper>}
                  </div>}

                  {!resumeReading && showCommentsIcon && <div className={classes.commentsIcon}>
                    <InteractionWrapper className={classes.interaction}>
                      <PostsItemComments
                        small={false}
                        commentCount={commentCount}
                        onClick={toggleComments}
                        unreadComments={hasUnreadComments}
                        newPromotedComments={hasNewPromotedComments}
                      />
                    </InteractionWrapper>
                  </div>}

                  {getReviewPhase() === "NOMINATIONS" && <InteractionWrapper className={classes.interaction}>
                    <PostsItemReviewVote post={post}/>
                  </InteractionWrapper>}

                  {postEligibleForReview(post) && postPassedNomination(post) && getReviewPhase() === "REVIEWS" && <span className={classes.reviewPostButton}>
                    <InteractionWrapper className={classes.interaction}>
                      <ReviewPostButton post={post} year={REVIEW_YEAR+""} reviewMessage={<LWTooltip title={<div><div>What was good about this post? How it could be improved? Does it stand the test of time?</div><p><em>{post.reviewCount || "No"} review{post.reviewCount !== 1 && "s"}</em></p></div>} placement="top">
                      Review
                    </LWTooltip>}/>
                    </InteractionWrapper>
                  </span>}

                  {(showNominationCount || showReviewCount) && <LWTooltip title={reviewCountsTooltip} placement="top">

                    <PostsItem2MetaInfo className={classes.reviewCounts}>
                      {showNominationCount && <span>{post.nominationCount2019 || 0}</span>}
                      {/* TODO:(Review) still 2019 */}
                      {showReviewCount && <span>{" "}<span className={classes.noReviews}>{" "}•{" "}</span>{post.reviewCount2019 || <span className={classes.noReviews}>0</span>}</span>}
                    </PostsItem2MetaInfo>

                  </LWTooltip>}
                </div>
                {bookmark && <div className={classes.bookmark}>
                  <InteractionWrapper className={classes.interaction}>
                    <BookmarkButton documentId={post._id} collectionName="Posts" initial={post.isBookmarked}/>
                  </InteractionWrapper>
                </div>}
                <div className={classes.mobileDismissButton}>
                  {showDismissButton && <InteractionWrapper className={classes.interaction}>
                    <DismissButton {...{showDismissButton, onDismiss}} />
                  </InteractionWrapper>}
                </div>

                {resumeReading &&
                  <div className={classes.sequenceImage}>
                    <img className={classes.sequenceImageImg}
                      src={`https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/c_fill,dpr_2.0,g_custom,h_96,q_auto,w_292/v1/${
                        resumeReading.sequence?.gridImageId
                          || resumeReading.collection?.gridImageId
                          || "sequences/vnyzzznenju0hzdv6pqb.jpg"
                      }`}
                    />
                  </div>
                }
              </PostsItemTooltipWrapper>
              <InteractionWrapper className={classes.interaction}>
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
              <div className={classes.newCommentsSection}>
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

          {renderDialogueMessages && <div className={classes.newCommentsSection}>
            <PostsItemNewDialogueResponses postId={post._id} unreadCount={post.unreadDebateResponseCount} />
          </div>}
        </div>
        {showMostValuableCheckbox && <div className={classes.mostValuableCheckbox}>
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
