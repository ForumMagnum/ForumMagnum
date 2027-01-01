import { useForumType } from '@/components/hooks/useForumType';
import { getForumKarma } from '@/lib/voting/forumKarma';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { registerComponent } from "../../lib/vulcan-lib/components";
import { flattenCommentBranch, type CommentTreeNode } from '../../lib/utils/unflatten';
import { useScrollHighlight } from '../hooks/useScrollHighlight';
import { useIsAboveBreakpoint } from '../hooks/useScreenWidth';
import isEmpty from 'lodash/isEmpty';
import qs from 'qs'
import classNames from 'classnames';
import { commentIdToLandmark, getCurrentSectionMark, getLandmarkY } from '@/lib/scrollUtils';
import { useLocation, useNavigate } from "../../lib/routeUtil";
import TableOfContentsDivider from "../posts/TableOfContents/TableOfContentsDivider";
import UsersNameDisplay from "../users/UsersNameDisplay";
import TableOfContentsRow from "../posts/TableOfContents/TableOfContentsRow";
import { defineStyles, useStyles } from '../hooks/useStyles';
import { useCommentPoolComments } from './CommentPool/CommentPoolContext';

const COMMENTS_TITLE_CLASS_NAME = 'CommentsTableOfContentsTitle';

const styles = defineStyles("CommentsTableOfContents", (theme: ThemeType) => ({
  root: {
    color: theme.palette.text.dim,
    //Override bottom border of title row for FixedToC but not in other uses of TableOfContentsRow
    '& .TableOfContentsRow-title': {
      borderBottom: "none",
    },
  },
  comment: {
    display: "inline-flex",
  },
  commentKarma: {
    width: 20,
    textAlign: "right",
    marginRight: 4,
  },
  postTitle: {
    minHeight: 76,
    paddingTop: 16,
    ...theme.typography.body2,
    ...theme.typography.postStyle,
    ...theme.typography.smallCaps,
    cursor: "pointer",
    fontSize: "1.3rem",
    paddingBottom: 16,
    display: 'flex',
    alignItems: 'center',
  },
  highlightUnread: {
    paddingLeft: 4,
    marginLeft: -7,
    borderLeft: `solid 3px ${theme.palette.secondary.main}`
  },
  '@global': {
    // Hard-coding this class name as a workaround for one of the JSS plugins being incapable of parsing a self-reference ($titleContainer) while inside @global
    [`body:has(.headroom--pinned) .${COMMENTS_TITLE_CLASS_NAME}, body:has(.headroom--unfixed) .${COMMENTS_TITLE_CLASS_NAME}`]: {
      opacity: 0,
    }
  }
}));

interface CommentsTableOfContentsProps {
  answersTree?: CommentTreeNode<CommentsList>[],
  post: PostsWithNavigation | PostsWithNavigationAndRevision,
  highlightDate: Date|undefined,
}

const CommentsTableOfContents = (props: CommentsTableOfContentsProps) => {
  const showSidebar = useIsAboveBreakpoint("md", false);
  return showSidebar ? <CommentsTableOfContentsInner {...props}/> : null;
}

const CommentsTableOfContentsInner = ({answersTree, post, highlightDate}: CommentsTableOfContentsProps) => {
  const classes = useStyles(styles);
  const { comments, commentTree } = useCommentPoolComments();
  const landmarks = useMemo(
    () => [...(answersTree ?? []).flatMap(flattenCommentBranch), ...comments].map(comment => commentIdToLandmark(comment._id)),
    [answersTree, comments]
  );
  const { landmarkName: highlightedLandmarkName } = useScrollHighlight(landmarks, { isSorted: true });
  const highlightedPath = useMemo(
    () => highlightedLandmarkName ? findPathToComment([...(answersTree ?? []), ...commentTree], highlightedLandmarkName) : null,
    [answersTree, commentTree, highlightedLandmarkName]
  );

  if (landmarks.length === 0) {
    return null;
  }
  
  return <div className={classes.root}>
    <CommentsTableOfContentsTitle post={post}/>

    {answersTree && answersTree.map(answer => <React.Fragment key={answer.item._id}>
      <ToCCommentBlock
        commentTree={answer} indentLevel={1}
        highlightedPath={getHighlightedPathInside(answer, highlightedPath)}
        highlightDate={highlightDate}
      />
      <TableOfContentsDivider/>
    </React.Fragment>)}
    {commentTree.map(comment => <ToCCommentBlock
      key={comment.item._id}
      commentTree={comment}
      indentLevel={1}
      highlightDate={highlightDate}
      highlightedPath={getHighlightedPathInside(comment, highlightedPath)}
    />)}
  </div>
}

const CommentsTableOfContentsTitle = ({post}: {
  post: PostsWithNavigation | PostsWithNavigationAndRevision
}) => {
  const classes = useStyles(styles);
  const [pageHeaderCoversTitle, setPageHeaderCoversTitle] = useState(false);
  const titleRef = useRef<HTMLAnchorElement|null>(null);
  const hideTitleContainer = pageHeaderCoversTitle;

  useEffect(() => {
    const target = titleRef.current;
    if (target) {
      // To prevent the comment ToC title from being hidden when scrolling up
      // This relies on the complementary `top: -1px` styling in `MultiToCLayout` on the parent sticky element
      const observer = new IntersectionObserver(([e]) => {
        setPageHeaderCoversTitle(e.intersectionRatio < 1);
      }, { threshold: [1] });
  
      observer.observe(target);
      return () => observer.unobserve(target);
    }
  }, []);

  return <a id="comments-table-of-contents" href="#" className={classNames(
    classes.postTitle,
    {[COMMENTS_TITLE_CLASS_NAME]: hideTitleContainer}
  )}
    onClick={ev => {
      ev.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }}
    ref={titleRef}
  >
    {post.title?.trim()}
  </a>
}

/** The IDs of the comments from the top level of the tree to the given one, including it. Null if it isn't in the tree. */
function findPathToComment(tree: CommentTreeNode<CommentsList>[], commentId: string): string[]|null {
  for (const { item, children } of tree) {
    if (item._id === commentId) {
      return [item._id];
    }
    const pathInChildren = findPathToComment(children, commentId);
    if (pathInChildren) {
      return [item._id, ...pathInChildren];
    }
  }
  return null;
}

/**
 * The highlight moves as the page scrolls, and there can be a thousand
 * comments in the table of contents. The blocks that the highlight isn't
 * inside of get null, so that they don't rerender when it moves.
 */
function getHighlightedPathInside({ item }: CommentTreeNode<CommentsList>, highlightedPath: string[]|null): string[]|null {
  return highlightedPath?.includes(item._id) ? highlightedPath : null;
}

const ToCCommentBlock = React.memo(function ToCCommentBlock({commentTree, indentLevel, highlightedPath, highlightDate}: {
  commentTree: CommentTreeNode<CommentsList>,
  indentLevel: number,
  /** The path to the comment that's highlighted, if that's this one or one under it */
  highlightedPath: string[]|null,
  highlightDate: Date|undefined,
}) {
  const { forumType } = useForumType();
  const classes = useStyles(styles);
  const navigate = useNavigate();
  const { query, location } = useLocation();
  const { entriesById, revealComment } = useCommentPoolComments();
  const comment = commentTree.item;
  
  const score = getForumKarma(comment, forumType);
  
  return <>
    <TableOfContentsRow
      indentLevel={indentLevel}
      highlighted={!!highlightedPath && highlightedPath[highlightedPath.length-1]===comment._id}
      dense
      href={"#"+comment._id}
      onClick={ev => {
        const commentTop = getLandmarkY(commentIdToLandmark(comment._id));
        if (commentTop) {
          // Add window.scrollY because window.scrollTo takes a relative scroll distance
          // rather than an absolute scroll position, and a +1 because of rounding issues
          // that otherwise cause us to wind up just above the comment such that the ToC
          // highlights the wrong one.
          const y = commentTop + window.scrollY - getCurrentSectionMark() + 1;
          window.scrollTo({ top: y, behavior: "smooth" });
        } else if (entriesById.has(comment._id)) {
          revealComment(comment._id);
        }

        delete query.commentId;
        navigate({
          ...location,
          search: isEmpty(query) ? '' : `?${qs.stringify(query)}`,
          hash: `#${comment._id}`,
        }, { skipRouter: true });
        ev.stopPropagation();
        ev.preventDefault();
      }}
    >
      <span className={classNames(classes.comment, {
        [classes.highlightUnread]: highlightDate && new Date(comment.postedAt) > new Date(highlightDate),
      })}>
        <span className={classes.commentKarma}>{score}</span>
        <CommentToCUsername comment={comment}/>
      </span>
    </TableOfContentsRow>
    
    {commentTree.children.map(child =>
      <ToCCommentBlock
        key={child.item._id}
        highlightedPath={getHighlightedPathInside(child, highlightedPath)}
        highlightDate={highlightDate}
        commentTree={child}
        indentLevel={indentLevel+1}
      />
    )}
  </>
});

/**
 * Username for a comment, shown in the comments table of contents. For hidden/
 * deleted users, this reproduces the logic in CommentUserName (this isn't a
 * shared component with CommentUserName because the styling and the click and
 * tooltip behaviors are different).
 */
function CommentToCUsername({comment}: {
  comment: CommentsList
}) {
  if (comment.deleted) {
    return <span>[comment deleted]</span>
  } else if (comment.hideAuthor || !comment.user || comment.user.deleted) {
    return <span>[anonymous]</span>
  } else {
    return <UsersNameDisplay user={comment.user} simple/>
  }
}

export default registerComponent('CommentsTableOfContents', CommentsTableOfContents, {
  areEqual: "auto"
});
