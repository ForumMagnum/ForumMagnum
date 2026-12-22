import { useForumType } from '@/components/hooks/useForumType';
import React, { useEffect, useMemo, useState } from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { useCurrentTime } from '../../lib/utils/timeUtil';
import moment from 'moment';
import { userIsAllowedToComment } from '../../lib/collections/users/helpers';
import { Menu } from '@/components/widgets/Menu';
import { useCurrentUser } from '../common/withUser';
import classNames from 'classnames';
import { postGetCommentCountStr, userIsPostCoauthor } from '../../lib/collections/posts/helpers';
import { commentIncludedInCounts } from '../../lib/collections/comments/helpers';
import CommentsNewForm, { CommentsNewFormProps } from './CommentsNewForm';
import { Link } from '../../lib/reactRouterWrapper';
import { userIsAdmin } from '../../lib/vulcan-users/permissions';

import CommentsViews from "./CommentsViews";
import Loading from "../vulcan-core/Loading";
import CalendarDate from "../common/CalendarDate";
import LastVisitList from "./LastVisitList";
import CantCommentExplanation from "./CantCommentExplanation";
import LWTooltip from "../common/LWTooltip";
import { CommentPoolProvider, type CommentPoolOptions } from "./CommentPool/CommentPoolProvider";
import { CommentPoolThreads, type CommentPoolThreadsProps } from "./CommentPool/CommentPoolThreads";
import { useCommentPoolComments } from "./CommentPool/CommentPoolContext";
import { standardInitialStates } from "./CommentPool/standardInitialStates";
import PostsPageCrosspostComments from "../posts/PostsPage/PostsPageCrosspostComments";
import MetaInfo from "../common/MetaInfo";
import Row from "../common/Row";
import SimpleDivider from "../widgets/SimpleDivider";
import CommentsListMeta from "./CommentsListMeta";
import { Typography } from "../common/Typography";
import { MenuItem } from "../common/Menus";
import { NEW_COMMENT_MARGIN_BOTTOM } from './constants';
import CommentsDraftList from './CommentsDraftList';
import { defineStyles, useStyles } from '../hooks/useStyles';
import { CommentTreeOptions } from './commentTree';

const styles = defineStyles("CommentsListSection", (theme: ThemeType) => ({
  root: {
    fontWeight: theme.typography.body1.fontWeight ?? 400,
    margin: "0px auto 15px auto",
    ...theme.typography.commentStyle,
    position: "relative"
  },
  maxWidthRoot: {
    maxWidth: 720,
  },
  commentCount: {
    color: theme.palette.grey[600],
    marginLeft: 10
  },
  commentSorting: {
    display: 'inline',
    color: theme.palette.text.secondary,
    marginRight: 12,
  },
  clickToHighlightNewSince: {
    display: 'inline',
    color: theme.palette.text.secondary,
    "@media print": { display: "none" },
  },
  button: {
    color: theme.palette.lwTertiary.main,
  },
  newComment: {
    border: theme.palette.border.commentBorder,
    position: 'relative',
    borderRadius: theme.borderRadius.small,
    marginBottom: NEW_COMMENT_MARGIN_BOTTOM,
    "@media print": {
      display: "none"
    }
  },
  newCommentLabel: {
    paddingLeft: 12,
    ...theme.typography.commentStyle,
    ...theme.typography.body2,
    fontWeight: 600,
    marginTop: 12
  },
  newCommentSublabel: {
    paddingLeft: 12,
    ...theme.typography.commentStyle,
    color: theme.palette.grey[600],
    marginTop: 4,
    fontStyle: "italic",
  },
  moderationLogLink: {
    "@media print": {
      display: "none",
    },
  },
}))

const noComments: CommentsList[] = [];

/**
 * The pool for the comments in a `CommentsListSection`, which has to be
 * somewhere inside of this. They're separate so that other parts of the page
 * can be inside the pool too.
 */
export const CommentsListSectionPoolProvider = ({comments, post, tag, highlightDate, totalComments, forceNotSingleLine, children, ...poolOptions}: {
  comments: CommentsList[]|undefined,
  post?: PostsMinimumInfo,
  tag?: TagBasicInfo,
  highlightDate: Date|undefined,
  totalComments: number,
  forceNotSingleLine?: boolean,
  children: React.ReactNode,
} & Pick<CommentPoolOptions, "loading"|"isPartialList"|"isPrimary">) => {
  const treeOptions: CommentTreeOptions = useMemo(() => ({
    highlightDate: highlightDate,
    post: post,
    postPage: true,
    showCollapseButtons: true,
    tag: tag,
  }), [highlightDate, post, tag]);

  return <CommentPoolProvider
    comments={comments ?? noComments}
    treeOptions={treeOptions}
    getInitialStates={standardInitialStates({ totalComments, topLevelStartsOpen: true, forceNotSingleLine })}
    totalComments={totalComments}
    expandAllOnSearch
    {...poolOptions}
  >
    {children}
  </CommentPoolProvider>
}

const CommentsListSection = ({
  post,
  tag,
  totalComments,
  loadAllComments,
  loadingMoreComments,
  newForm=true,
  newFormProps={},
  highlightDate,
  hideDateHighlighting,
  setHighlightDate,
  ignoreUrl,
  scrollContainerRef,
}: {
  post?: PostsDetails,
  tag?: TagBasicInfo,
  totalComments: number,
  loadAllComments: () => void,
  loadingMoreComments: boolean,
  newForm: boolean,
  newFormProps?: Partial<CommentsNewFormProps>,
  highlightDate: Date|undefined,
  hideDateHighlighting?: boolean,
  setHighlightDate: (newValue: Date|undefined) => void,
} & Pick<CommentPoolThreadsProps, "ignoreUrl"|"scrollContainerRef">) => {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const [restoreScrollPos, setRestoreScrollPos] = useState(-1);

  useEffect(() => {
    if (restoreScrollPos === -1) return;

    window.scrollTo({top: restoreScrollPos})
    setRestoreScrollPos(-1);
  }, [restoreScrollPos])

  // TODO: Update "author has blocked you" message to include link to moderation guidelines (both author and LW)

  const postAuthor = post?.user || null;
  const commentingPermission = userIsAllowedToComment(currentUser, post ?? null, postAuthor, false);

  const userIsDebateParticipant =
    currentUser
    && post?.debate
    && (currentUser._id === postAuthor?._id || userIsPostCoauthor(currentUser, post));
    
  const commentCountNode = !!totalComments && <span className={classes.commentCount}>{totalComments}</span>

  return (
    <div className={classNames(classes.root, {[classes.maxWidthRoot]: !tag})}>
      <div id="comments"/>

      {newForm
        && (!currentUser || !post || commentingPermission.canComment)
        && (!post?.draft || userIsDebateParticipant || userIsAdmin(currentUser))
        && <div
          id="posts-thread-new-comment"
          className={classes.newComment}
        >
          <div className={classes.newCommentLabel}>New Comment</div>
          {post?.isEvent && !!post.rsvps?.length && (
            <div className={classes.newCommentSublabel}>
              Everyone who RSVP'd to this event will be notified.
            </div>
          )}
              <CommentsNewForm
                post={post}
                tag={tag}
                prefilledProps={userIsDebateParticipant ? { debateResponse: true } : {}}
                interactionType="comment"
                {...newFormProps}
                {...(userIsDebateParticipant ? { formProps: { post } } : {})}
              />
        </div>}
      {currentUser && post && !commentingPermission.canComment &&
        <CantCommentExplanation reason={commentingPermission.reason}/>
      }
      {currentUser && post && <CommentsDraftList userId={currentUser._id} postId={post._id} initialLimit={1} showTotal silentIfEmpty />}
      {totalComments ? <CommentsListSectionTitle
        post={post}
        totalComments={totalComments}
        loadAllComments={loadAllComments}
        loadingMoreComments={loadingMoreComments}
        highlightDate={highlightDate}
        hideDateHighlighting={hideDateHighlighting}
        setHighlightDate={setHighlightDate}
        setRestoreScrollPos={setRestoreScrollPos}
      /> : null}
      <CommentPoolThreads ignoreUrl={ignoreUrl} scrollContainerRef={scrollContainerRef} />
      <PostsPageCrosspostComments />
      <Row justifyContent="flex-end">
        <LWTooltip title="View deleted comments and banned users">
          <Link to="/moderation" className={classes.moderationLogLink}>
            <MetaInfo>Moderation Log</MetaInfo>
          </Link>
        </LWTooltip>
      </Row>
    </div>
  );
}

function CommentsListSectionTitle({
  post,
  totalComments,
  loadAllComments,
  loadingMoreComments,
  highlightDate,
  hideDateHighlighting,
  setHighlightDate,
  setRestoreScrollPos,
}: {
  post?: PostsDetails,
  totalComments: number,
  loadAllComments: () => void,
  loadingMoreComments: boolean,
  highlightDate: Date|undefined,
  hideDateHighlighting?: boolean,
  setHighlightDate: (newValue: Date|undefined) => void,
  setRestoreScrollPos: (newValue: number) => void,
}) {
  const { forumType } = useForumType();
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const { comments } = useCommentPoolComments();
  // A post's comment count leaves out some of the comments that are displayed, eg deleted ones
  const commentCount = post ? comments.filter(commentIncludedInCounts).length : comments.length;
  const newCommentsSinceDate = highlightDate
    ? comments.filter(comment => new Date(comment.postedAt).getTime() > new Date(highlightDate).getTime()).length
    : 0;
  const now = useCurrentTime();

  const [anchorEl,setAnchorEl] = useState<HTMLElement|null>(null);

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  }

  const handleDateChange = (date: Date) => {
    setHighlightDate(date)
    setAnchorEl(null);
  }


  const suggestedHighlightDates = [moment(now).subtract(1, 'day'), moment(now).subtract(1, 'week'), moment(now).subtract(1, 'month'), moment(now).subtract(1, 'year')]
  let commentSortNode = (commentCount < totalComments) ?
    <span>
      Rendering {commentCount}/{totalComments} comments, sorted by <CommentsViews post={post} setRestoreScrollPos={setRestoreScrollPos} />
      {loadingMoreComments ? <Loading /> : <a onClick={() => loadAllComments()}> (show all) </a>}
    </span> :
    <span>
      {postGetCommentCountStr(post, forumType, totalComments)}, sorted by <CommentsViews post={post} setRestoreScrollPos={setRestoreScrollPos} />
    </span>

  const contentType = "comments";

  return <CommentsListMeta>
    <Typography
      variant="body2"
      component='span'
      className={classes.commentSorting}
    >
      {commentSortNode}
    </Typography>
    {post && !hideDateHighlighting && <Typography
      variant="body2"
      component='span'
      className={classes.clickToHighlightNewSince}
    >
      {highlightDate && newCommentsSinceDate>0 && `Highlighting ${newCommentsSinceDate} new ${contentType} since `}
      {highlightDate && !newCommentsSinceDate && `No new ${contentType} since `}
      {!highlightDate && `Click to highlight new ${contentType} since: `}
      <a className={classes.button} onClick={handleClick}>
        <CalendarDate date={highlightDate || now}/>
      </a>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
      >
        {currentUser && post && <LastVisitList
          postId={post._id}
          currentUser={currentUser}
          clickCallback={handleDateChange}/>}
        <SimpleDivider />
        {suggestedHighlightDates.map(date => {
          return <MenuItem key={date.toString()} onClick={() => handleDateChange(date.toDate())}>
            {date.calendar().toString()}
          </MenuItem>
        })}
      </Menu>
    </Typography>}
  </CommentsListMeta>
}

export default registerComponent("CommentsListSection", CommentsListSection, {
  areEqual: "auto"
});


