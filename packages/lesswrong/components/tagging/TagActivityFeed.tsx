"use client";
import React from 'react';
import SingleColumnSection from "../common/SingleColumnSection";
import { MixedTypeFeed } from "../common/MixedTypeFeed";
import TagRevisionItem from "./TagRevisionItem";
import CommentPool from "../comments/CommentPool/CommentPool";
import NewTagItem from "./NewTagItem";
import SectionTitle from "../common/SectionTitle";
import { AllTagsActivityFeedQuery } from '../common/feeds/feedQueries';

const TagActivityFeed = ({pageSize = 50}: {
  pageSize?: number
}) => {
  return <SingleColumnSection>
    <SectionTitle title={`Recent Wikitag Activity`}/>
    <MixedTypeFeed
      pageSize={pageSize}
      query={AllTagsActivityFeedQuery}
      variables={{}}
      renderers={{
        tagCreated: {
          render: (tag: TagCreationHistoryFragment) =>
            <NewTagItem tag={tag} />
        },
        tagRevision: {
          render: (revision: RevisionTagFragment) => <div>
            {revision?.tag && <TagRevisionItem
              tag={revision.tag}
              revision={revision}
              headingStyle="full"
              documentId={revision.tag._id}
            />}
          </div>,
        },
        tagDiscussionComment: {
          render: (comment: CommentsListWithParentMetadata) => <div>
            <CommentPool
              treeOptions={{
                showPostTitle: true,
                tag: comment.tag || undefined,
              }}
              comments={[comment]}
              loadReplies="all"
            />
          </div>
        }
      }}
    />
  </SingleColumnSection>
}

export default TagActivityFeed;


