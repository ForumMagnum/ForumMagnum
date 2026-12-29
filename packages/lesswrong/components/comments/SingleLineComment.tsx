import { useForumType } from '@/components/hooks/useForumType';
import { registerComponent } from '../../lib/vulcan-lib/components';
import React from 'react';
import { useHover } from '../common/withHover';
import classNames from 'classnames';
import withErrorBoundary from '../common/withErrorBoundary';
import { commentGetKarma } from '../../lib/collections/comments/helpers'
import { isMobile } from '../../lib/utils/isMobile'
import { CommentTreeOptions } from './commentTree';
import { metaNoticeClassName } from "./CommentsItem/metaNoticeStyles";
import FormatDate from "../common/FormatDate";
import ShowParentComment from "./ShowParentComment";
import CommentUserName from "./CommentsItem/CommentUserName";
import CommentShortformIcon from "./CommentsItem/CommentShortformIcon";
import PostsItemComments from "../posts/PostsItemComments";
import ContentStyles from "../common/ContentStyles";
import LWPopper from "../common/LWPopper";
import CommentPool from "./CommentPool/CommentPool";
import { truncatedInitialStates } from "./CommentPool/standardInitialStates";
import { defineStyles, useStyles } from '../hooks/useStyles';

export const SINGLE_LINE_PADDING_TOP = 5

export const singleLineCommentBoxStyles = defineStyles("SingleLineCommentBox", (theme: ThemeType) => ({
  box: {
    borderRadius: 3,
    backgroundColor: theme.palette.panelBackground.singleLineComment,
    '&:hover': {
      backgroundColor: theme.palette.panelBackground.singleLineCommentHovered,
    },
    marginTop: 0,
    marginBottom: 0,
    paddingLeft: 8,
    paddingRight: 8,
    color: theme.palette.text.dim60,
    whiteSpace: "nowrap",
  },
}), { stylePriority: -1 });

const styles = defineStyles("SingleLineComment", (theme: ThemeType) => ({
  root: {
    position: "relative",
    cursor: "pointer",
  },
  placeholder: {
    height: 30,
  },
  commentInfo: {
    display: "flex",
  },
  username: {
    display:"inline-block",
    padding: SINGLE_LINE_PADDING_TOP,
    '& a, & a:hover': {
      color: theme.palette.link.unmarked,
    },
    fontWeight: 600,
    marginRight: 10,
  },
  parentComment: {
    position: "relative",
    top: 5,
  },
  leadingInfo: {
    display:"inline-block",
    textAlign: "center",
    paddingTop: SINGLE_LINE_PADDING_TOP,
    paddingRight: SINGLE_LINE_PADDING_TOP,
    flexGrow: 0,
    flexShrink: 0,
  },
  date: {
    display:"inline-block",
    padding: SINGLE_LINE_PADDING_TOP,
    paddingRight: 8,
    paddingLeft: 8
  },
  llmText: {
    fontFamily: '"cronos-pro", serif',
  },
  truncatedHighlight: {
    padding: SINGLE_LINE_PADDING_TOP,
    display: "inline",
    flexGrow: 1,
    overflow: "hidden",
    textOverflow: "ellipsis",
    // Safari shows a native tooltip with the full text of ellipsis-truncated
    // elements, which duplicates our hover preview. An empty block-level
    // pseudo-element suppresses it.
    '&::after': {
      content: '""',
      display: "block",
    },

    marginTop: 0,
    marginBottom: 0,
    '& *': {
      display: "inline"
    },
    '& blockquote, & br, & figure, & img': {
      display: "none"
    },
    '& p': {
      marginRight: 6
    },
    '& strong': {
      fontWeight: theme.typography.body2.fontWeight
    }
  },
  isAnswer: {
    fontSize: theme.typography.body2.fontSize,
    lineHeight: theme.typography.body2.lineHeight,
    '& a, & a:hover': {
      textShadow:"none",
      color: theme.typography.body1.color,
      backgroundImage: "none"
    }
  },
  odd: {
    backgroundColor: theme.palette.panelBackground.default,
    '&:hover': {
      backgroundColor: theme.palette.panelBackground.singleLineCommentOddHovered,
    }
  },
  metaNotice: {
    marginRight: 8
  },
  postTitle: {
    marginRight: 20
  },
  preview: {
    width: 400,
    boxShadow: theme.palette.boxShadow.lwCard,
  },
  deemphasize: {
    opacity: 0.5
  }
}))

export type SingleLineCommentStyles = typeof styles;

const SingleLineComment = ({treeOptions, comment, nestingLevel, isParentHidden, showDescendentCount }: {
  treeOptions: CommentTreeOptions,
  comment: CommentsList,
  nestingLevel: number,
  /** Whether this is a reply to a comment that isn't being shown above it */
  isParentHidden: boolean,
  showDescendentCount?: boolean,
}) => {
  const { forumType } = useForumType();
  const classes = useStyles(styles);
  const boxClasses = useStyles(singleLineCommentBoxStyles);
  const {anchorEl, hover, eventHandlers} = useHover();
  
  if (!comment) return null
  
  const { enableHoverPreview=true, hideSingleLineMeta, post, singleLinePostTitle, deemphasizeCommentsExcludingUserIds } = treeOptions;

  const contentToRender = comment.title || comment.contents?.plaintextMainText;
  const isModelText = !!comment.llmRunId && !!comment.contents?.html?.includes('class="llm-content-block"');
  const displayHoverOver = hover && ((comment.baseScore ?? 0) > -5) && !isMobile() && enableHoverPreview
  const renderHighlight = ((comment.baseScore ?? 0) > -5) && !comment.deleted

  const effectiveNestingLevel = nestingLevel + (treeOptions.switchAlternatingHighlights ? 1 : 0);
  
  const deempphasizeComment = !!deemphasizeCommentsExcludingUserIds && !deemphasizeCommentsExcludingUserIds.has(comment.userId ?? '')

  return (
    <div className={classes.root} {...eventHandlers}>
      <ContentStyles
        contentType={comment.answer ? "post" : "comment"}
        className={classNames(
          boxClasses.box,
          classes.commentInfo,
          comment.answer && classes.isAnswer,
          ((effectiveNestingLevel%2) !== 0) && classes.odd,
          deempphasizeComment && classes.deemphasize
        )}
      >
        {post && <CommentShortformIcon comment={comment} post={post} simple/>}

        {isParentHidden && <span className={classes.parentComment}>
          <ShowParentComment />
        </span>}
        {!comment.draft && <span className={classes.leadingInfo}>
          {commentGetKarma(comment, forumType)}
        </span>}
        {comment.draft && <span className={classes.leadingInfo}>
          [Draft]
        </span>}
        <CommentUserName
          comment={comment}
          simple
          className={classes.username}
        />
        {!hideSingleLineMeta && <span className={classes.date}>
          <FormatDate date={comment.postedAt} tooltip={false}/>
        </span>}
        {renderHighlight && <ContentStyles contentType="comment" className={classNames(classes.truncatedHighlight, isModelText && classes.llmText)}> 
          {singleLinePostTitle && <span className={classNames(metaNoticeClassName, classes.postTitle)}>{post?.title}</span>}
          { comment.nominatedForReview && !hideSingleLineMeta && <span className={classNames(metaNoticeClassName, classes.metaNotice)}>Nomination</span>}
          { comment.reviewingForReview && !hideSingleLineMeta && <span className={classNames(metaNoticeClassName, classes.metaNotice)}>Review</span>}
          { comment.promoted && !hideSingleLineMeta && <span className={classNames(metaNoticeClassName, classes.metaNotice)}>Pinned</span>}
          {contentToRender}
        </ContentStyles>}
        {showDescendentCount && comment.descendentCount>0 && <PostsItemComments
          small={true}
          commentCount={comment.descendentCount}
          unreadComments={false}
          newPromotedComments={false}
        />}
      </ContentStyles>
      <LWPopper
        open={displayHoverOver}
        anchorEl={anchorEl}
        placement="bottom-end"
        clickable={false}
      >
          <div className={classes.preview}>
            <CommentPool
              comments={[comment]}
              treeOptions={{
                ...treeOptions,
                hideReply: true,
                hideVoteBottom: true,
                initialShowEdit: false,
                switchAlternatingHighlights: false,
                showEditInContext: false
              }}
              getInitialStates={truncatedInitialStates}
              hoverPreview
              ignoreUrl
            />
          </div>
      </LWPopper>
    </div>
  )
};

export const SingleLineCommentPlaceholder = ({nestingLevel}: {
  nestingLevel: number
}) => {
  const classes = useStyles(styles);
  const boxClasses = useStyles(singleLineCommentBoxStyles);
  return <div className={classes.root}>
    <ContentStyles
      contentType={"comment"}
      className={classNames(
        classes.placeholder,
        boxClasses.box,
        classes.commentInfo,
        ((nestingLevel%2) !== 0) && classes.odd,
      )}
    >{" "}</ContentStyles>
  </div>
}

export default registerComponent('SingleLineComment', SingleLineComment, {
  hocs: [withErrorBoundary],
  areEqual: {
    treeOptions: "shallow",
  },
});


