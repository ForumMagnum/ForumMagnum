import { registerComponent } from '../../lib/vulcan-lib/components';
import React from 'react';
import withErrorBoundary from '../common/withErrorBoundary';
import PostsItem from "../posts/PostsItem";
import SectionTitle from "../common/SectionTitle";

export type PostWithRelations = {
  _id: string;
  sourcePostRelations: Array<{
    _id: string;
    sourcePost?: PostsListWithVotes | null;
  }>;
  targetPostRelations: Array<{
    _id: string;
    sourcePostId: string;
    targetPostId: string;
    targetPost?: PostsListWithVotes | null;
  }>;
};

const RelatedQuestionsList = ({post}: {
  post: PostWithRelations,
}) => {
  const sourcePostRelations = post.sourcePostRelations.filter(rel => !!rel.sourcePost)
  const targetPostRelations = post.targetPostRelations.filter(rel => (rel.sourcePostId === post._id && !!rel.targetPost))

  const totalRelatedQuestionCount = sourcePostRelations.length + targetPostRelations.length
  
  const showParentLabel = sourcePostRelations.length > 0
  const showSubQuestionLabel = (sourcePostRelations.length > 0) && (targetPostRelations.length > 0)
  
  if (!totalRelatedQuestionCount) return null

  return (
    <div className="mb-[100px] w-post-column max-lg:mx-auto max-lg:w-auto">

      {(totalRelatedQuestionCount > 0) && <SectionTitle title={`${totalRelatedQuestionCount} Related Questions`} />}
      
      {showParentLabel && <div className="mt-4 mb-1 type-body2 text-grey-700">Parent Question{(sourcePostRelations.length > 1) && "s"}</div>}
      {sourcePostRelations.map((rel, i) => rel.sourcePost && 
        <PostsItem
          key={rel._id}
          post={rel.sourcePost}
          index={i}
        />
      )}
      {showSubQuestionLabel && <div className="mt-4 mb-1 type-body2 text-grey-700">Sub-Questions</div>}
      {targetPostRelations.map((rel, i) => {
        const parentQuestionId = rel.targetPostId;
        const subQuestionTargetPostRelations = post.targetPostRelations.filter(rel => rel.sourcePostId === parentQuestionId);
        const showSubQuestions = subQuestionTargetPostRelations.length >= 1;
        if (!rel.targetPost) return null
        return (
          <div key={rel._id} className="mb-2" >
            <PostsItem 
              post={rel.targetPost} 
              index={i}
              showPostedAt={false}
              showIcons={false}
              showBottomBorder={!showSubQuestions}
              defaultToShowComments={true}
            />
            {showSubQuestions && <div className="border-l border-grey-alpha/15 pl-2">
              {subQuestionTargetPostRelations.map((rel, i) => rel.targetPost && <PostsItem 
                key={rel._id}
                post={rel.targetPost} 
                showPostedAt={false}
                showIcons={false}
                defaultToShowComments={true}
                index={i}
              />)}
            </div>}
          </div>
        )
      })}
    </div>
  )
}

export default registerComponent('RelatedQuestionsList', RelatedQuestionsList, {
  hocs: [withErrorBoundary]
});


