import React, {useState, useCallback} from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { unflattenComments, CommentTreeNode } from '../../lib/utils/unflatten';
import withErrorBoundary from '../common/withErrorBoundary'
import { tagGetDiscussionUrl } from '../../lib/collections/tags/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import { truncate } from '../../lib/editor/ellipsize';
import type { CommentTreeOptions } from '../comments/commentTree';
import { TagCommentType } from '../../lib/collections/comments/types';
import { useOrderPreservingArray } from '../hooks/useOrderPreservingArray';
import { useRecentDiscussionViewTracking } from './useRecentDiscussionViewTracking';
import CommentsNode from "../comments/CommentsNode";
import { ContentItemBody } from "../contents/ContentItemBody";
import ContentStyles from "../common/ContentStyles";
import { maybeDate } from '@/lib/utils/dateUtils';
import { useTracking } from "../../lib/analyticsEvents";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';
import { useWikiLabels } from '@/components/hooks/useWikiLabels';

const styles = defineStyles('RecentDiscussionTag', (theme: ThemeType) => ({
  root: {
    marginBottom: 32,
    position: "relative",
    minHeight: 58,
    boxShadow: theme.palette.boxShadow.default,
    borderRadius: 3,
    backgroundColor: theme.palette.panelBackground.recentDiscussionThread,
  },
  title: {
    ...theme.typography.display2,
    ...theme.typography.commentStyle,
    ...theme.typography.smallCaps,
    marginTop: 0,
    marginBottom: 8,
    display: "block",
    fontSize: "1.75rem",
  },
  tag: {
    paddingTop: 18,
    paddingLeft: 16,
    paddingRight: 16,
    paddingBottom: 12,
    background: theme.palette.panelBackground.default,
    borderRadius: 3,
    marginBottom: 4,

    [breakpoints.down('xs')]: {
      paddingTop: 16,
      paddingLeft: 14,
      paddingRight: 14,
    },
  },
  content: {
    marginLeft: 4,
    marginRight: 4,
    paddingBottom: 1
  },
  commentsList: {
    marginTop: 12,
    marginLeft: 12,
    marginBottom: 8,
    [breakpoints.down('sm')]: {
      marginLeft: 0,
      marginRight: 0,
      marginBottom: 0
    }
  },
  metadata: {
    fontSize: "1.1rem",
    color: theme.palette.text.dim3,
    ...theme.typography.commentStyle,
  },
}));

const RecentDiscussionTag = ({tag, refetch = () => {}, comments, expandAllThreads: initialExpandAllThreads, tagCommentType = "DISCUSSION"}: {
  tag: TagRecentDiscussion,
  refetch?: any,
  comments: Array<CommentsList>,
  expandAllThreads?: boolean
  tagCommentType?: TagCommentType,
}) => {
  const wiki = useWikiLabels();
  const classes = useStyles(styles);
  const [truncated, setTruncated] = useState(true);
  const [expandAllThreads, setExpandAllThreads] = useState(false);
  const { captureEvent } = useTracking();
  
  const viewTrackingRef = useRecentDiscussionViewTracking({
    documentId: tag._id,
    documentType: 'tag',
  });
  
  const lastCommentId = comments && comments[0]?._id
  const nestedComments = useOrderPreservingArray(unflattenComments(comments), (comment) => comment.item._id);
  
  const clickExpandDescription = useCallback(() => {
    setTruncated(false);
    setExpandAllThreads(true);
    
    captureEvent("readMoreClicked", {
      tagId: tag._id,
      tagName: tag.name,
      pageSectionContext: "recentDiscussion"
    });
  }, [tag._id, tag.name, captureEvent]);

  
  const descriptionHtml = tag.description?.html;
  const readMore = `<a>(Read More)</a>`;
  const maybeTruncatedDescriptionHtml = truncated
    ? truncate(descriptionHtml, tag.descriptionTruncationCount || 2, "paragraphs", readMore)
    : descriptionHtml;
  
  const commentTreeOptions: CommentTreeOptions = {
    refetch,
    scrollOnExpand: false,
    lastCommentId: lastCommentId,
    highlightDate: maybeDate(tag.lastVisitedAt ?? undefined),
    tag: tag,
    condensed: true,
  }
  
  const metadataWording = tag.wikiOnly ? "Wiki page" : `${wiki.tag} page - ${tag.postCount} posts`;
  
  return (
    <div ref={viewTrackingRef} className={classes.root}>
      <div className={classes.tag}>
        <Link to={tagGetDiscussionUrl(tag)} className={classes.title}>
          {tag.name}
        </Link>
        
        <div className={classes.metadata}>
          <span>{metadataWording}</span>
        </div>
        
        <div onClick={clickExpandDescription}>
          <ContentStyles contentType="comment">
            <ContentItemBody
              dangerouslySetInnerHTML={{__html: maybeTruncatedDescriptionHtml||""}}
              description={`tag ${tag.name}`}
            />
          </ContentStyles>
        </div>
      </div>
      
      {nestedComments.length ? <div className={classes.content}>
        <div className={classes.commentsList}>
          {nestedComments.map((comment: CommentTreeNode<CommentsList>) =>
            <div key={comment.item._id}>
              <CommentsNode
                treeOptions={commentTreeOptions}
                startThreadTruncated={true}
                expandAllThreads={initialExpandAllThreads || expandAllThreads}
                nestingLevel={1}
                comment={comment.item}
                childComments={comment.children}
                key={comment.item._id}
              />
            </div>
          )}
        </div>
      </div> : null}
    </div>
  )
}

export default registerComponent('RecentDiscussionTag', RecentDiscussionTag, {
  hocs: [withErrorBoundary],
});
