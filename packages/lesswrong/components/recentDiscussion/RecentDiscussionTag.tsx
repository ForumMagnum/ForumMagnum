import React, {useState, useCallback} from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import withErrorBoundary from '../common/withErrorBoundary'
import { tagGetDiscussionUrl } from '../../lib/collections/tags/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import { truncate } from '../../lib/editor/ellipsize';
import type { CommentTreeOptions } from '../comments/commentTree';
import { TagCommentType } from '../../lib/collections/comments/types';
import { useOrderPreservingArray } from '../hooks/useOrderPreservingArray';
import { useRecentDiscussionViewTracking } from './useRecentDiscussionViewTracking';
import CommentPool from "../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../comments/CommentPool/standardInitialStates";
import { ContentItemBody } from "../contents/ContentItemBody";
import ContentStyles from "../common/ContentStyles";
import { maybeDate } from '@/lib/utils/dateUtils';
import { useTracking } from "../../lib/analyticsEvents";

const getCommentId = (comment: CommentsList) => comment._id;

const RecentDiscussionTag = ({tag, refetch = () => {}, comments, expandAllThreads: initialExpandAllThreads, tagCommentType = "DISCUSSION"}: {
  tag: TagRecentDiscussion,
  refetch?: any,
  comments: Array<CommentsList>,
  expandAllThreads?: boolean
  tagCommentType?: TagCommentType,
}) => {
  const [truncated, setTruncated] = useState(true);
  const [expandAllThreads, setExpandAllThreads] = useState(false);
  const { captureEvent } = useTracking();
  
  const viewTrackingRef = useRecentDiscussionViewTracking({
    documentId: tag._id,
    documentType: 'tag',
  });
  
  const orderedComments = useOrderPreservingArray(comments, getCommentId);
  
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
    highlightDate: maybeDate(tag.lastVisitedAt ?? undefined),
    tag: tag,
    condensed: true,
  }
  
  const metadataWording = tag.wikiOnly ? "Wiki page" : `Wikitag page - ${tag.postCount} posts`;
  
  return (
    <div ref={viewTrackingRef} className="relative mb-8 min-h-[58px] rounded-sm bg-panel-recent-discussion-thread shadow-default">
      <div className="mb-1 rounded-sm bg-panel-default px-4 pt-[18px] pb-3 max-sm:px-3.5 max-sm:pt-4">
        <Link to={tagGetDiscussionUrl(tag)} className="type-display2 mt-0 mb-2 block text-[1.75rem] type-content-numerals type-small-caps">
          {tag.name}
        </Link>
        
        <div className="text-[1.1rem] text-grey-600 type-content-numerals">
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
      
      {orderedComments.length ? <div className="mx-1 pb-px">
        <div className="mt-3 mb-2 ml-3 max-md:mx-0 max-md:mb-0">
          <CommentPool
            comments={orderedComments}
            treeOptions={commentTreeOptions}
            getInitialStates={standardInitialStates({ startTruncated: true, condensed: true })}
            expandAll={initialExpandAllThreads || expandAllThreads}
          />
        </div>
      </div> : null}
    </div>
  )
}

export default registerComponent('RecentDiscussionTag', RecentDiscussionTag, {
  hocs: [withErrorBoundary],
});
