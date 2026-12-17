import React, { useCallback, useRef } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import CommentsNode from '@/components/comments/CommentsNode';
import { isMapPin, isPost, isSequence, type ModerationContentItem } from './helpers';
import ForumIcon from '@/components/common/ForumIcon';
import { Link } from '@/lib/reactRouterWrapper';
import { postGetPageUrl } from '@/lib/collections/posts/helpers';
import PostBodyPrefix from '@/components/posts/PostsPage/PostBodyPrefix';
import ContentStyles from '@/components/common/ContentStyles';
import { ContentItemBody } from '@/components/contents/ContentItemBody';
import PostActionsButton from '@/components/dropdowns/posts/PostActionsButton';
import { ModerationMapPinDetail } from './ModerationMapPin';
import { ModerationSequenceDetail } from './ModerationSequence';
import UsersName from '@/components/users/UsersName';
import ModerationCommentPostContext from './ModerationCommentPostContext';

const styles = defineStyles('ModerationContentDetail', (theme: ThemeType) => ({
  root: {
    backgroundColor: theme.palette.background.paper,
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
  },
  contentWrapper: {
    overflowY: 'auto',
    flex: 1,
    minHeight: 0,
  },
  empty: {
    padding: 40,
    textAlign: 'center',
    color: theme.palette.grey[600],
    fontSize: 14,
  },
  scrollToBottomButton: {
    position: 'absolute',
    bottom: '10vh',
    right: 24,
    width: 40,
    height: 40,
    borderRadius: '50%',
    backgroundColor: theme.palette.grey[500],
    color: theme.palette.background.paper,
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: theme.palette.boxShadow.default,
    transition: 'background-color 0.2s ease, box-shadow 0.2s ease',
    zIndex: 1000,
    '&:hover': {
      backgroundColor: theme.palette.grey[700],
      boxShadow: theme.palette.boxShadow.lwCard,
    },
  },
  commentsNode: {
    overflow: 'hidden',
    '& .comments-node': {
      borderTop: 'unset',
      borderLeft: 'unset',
      borderRight: 'unset',
    }
  },
  postContent: {
    padding: 16,
    borderLeft: `1px solid ${theme.palette.grey[300]}`,
  },
  postTitleRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 12,
  },
  postTitle: {
    display: 'block',
    ...theme.typography.headerStyle,
    fontSize: 38,
    flexGrow: 1,
    minWidth: 0,
  },
  postActionsButton: {
    flexShrink: 0,
    marginTop: 8,
    color: theme.palette.grey[600],
  },
  draftNotice: {
    fontSize: 20,
    color: theme.palette.grey[700],
    marginBottom: 4,
  },
  coauthors: {
    ...theme.typography.commentStyle,
    fontSize: 14,
    color: theme.palette.grey[700],
    marginBottom: 12,
  },
}));
const ModerationContentDetail = ({
  item,
  inboxPane = false,
}: {
  item: ModerationContentItem | null;
  /**
   * The Inbox tab's rejected-content pane, which shows a comment's post and
   * parent, and has no scroll-to-bottom button.
   */
  inboxPane?: boolean;
}) => {
  const classes = useStyles(styles);
  const contentWrapperRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    if (contentWrapperRef.current) {
      const commentFormElement = contentWrapperRef.current.querySelector('#posts-thread-new-comment');
      if (commentFormElement) {
        commentFormElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, []);

  if (!item) {
    return (
      <div className={classes.root}>
        <div className={classes.contentWrapper} ref={contentWrapperRef}>
          <div className={classes.empty}>
            Select content to view details
          </div>
        </div>
      </div>
    );
  }

  if (isMapPin(item)) {
    return <div className={classes.root}>
      <div className={classes.contentWrapper} ref={contentWrapperRef}>
        <ModerationMapPinDetail item={item} />
      </div>
    </div>;
  }

  if (isSequence(item)) {
    return <div className={classes.root}>
      <div className={classes.contentWrapper} ref={contentWrapperRef}>
        <ModerationSequenceDetail sequence={item} />
      </div>
    </div>;
  }

  const post = isPost(item);

  return (
    <div className={classes.root}>
      <div className={classes.contentWrapper} ref={contentWrapperRef}>
        {post
          ? <div className={classes.postContent}>
            {item.draft && <div className={classes.draftNotice}>[Draft]</div>}
            <div className={classes.postTitleRow}>
              <Link to={postGetPageUrl(item)} className={classes.postTitle}>
                {item.title}
              </Link>
              <PostActionsButton post={item} vertical flip className={classes.postActionsButton} />
            </div>
            {!!item.coauthors?.length && <div className={classes.coauthors}>
              Co-authors: {item.coauthors.map((coauthor, i) => <span key={coauthor._id}>
                {i > 0 && ", "}
                <UsersName user={coauthor} /> ({coauthor.karma} karma)
              </span>)}
            </div>}
            <PostBodyPrefix post={item} />
            <ContentStyles contentType="postHighlight">
              <ContentItemBody
                dangerouslySetInnerHTML={{__html: item.contents?.html ?? ''}}
              />
            </ContentStyles>
          </div>
          : <div className={classes.commentsNode}>
            {inboxPane && item.postId && <ModerationCommentPostContext postId={item.postId} showOpeningText={!item.parentCommentId} />}
            <CommentsNode treeOptions={{showPostTitle: !inboxPane || !item.postId}} comment={item} forceUnTruncated forceUnCollapsed showParentDefault={inboxPane}/>
            </div>
          }
      </div>
      {post && !inboxPane && (
        <button 
          className={classes.scrollToBottomButton} 
          onClick={scrollToBottom}
          aria-label="Scroll to bottom"
        >
          <ForumIcon icon="NarrowArrowDown" />
        </button>
      )}
    </div>
  );
};

export default ModerationContentDetail;
