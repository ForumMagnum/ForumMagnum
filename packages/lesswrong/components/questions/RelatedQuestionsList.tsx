import { registerComponent } from '../../lib/vulcan-lib/components';
import React from 'react';
import classNames from 'classnames';
import withErrorBoundary from '../common/withErrorBoundary';
import PostsItem from "../posts/PostsItem";
import SectionTitle from "../common/SectionTitle";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles('RelatedQuestionsList', (theme: ThemeType) => ({
  root: {
    width: 650 + (32),
    marginBottom: 100,
    [breakpoints.down('md')]: {
      width: "unset",
      marginLeft: "auto",
      marginRight: "auto"
    }
  },
  header: {
    marginTop: 16,
    marginBottom: 4,
    color: theme.palette.grey[700]
  },
  subQuestion: {
    marginBottom: 8,
  },
  subSubQuestions: {
    paddingLeft: 8,
    borderLeft: theme.palette.border.slightlyFaint,
  }
}))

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
  const classes = useStyles(styles);
  const sourcePostRelations = post.sourcePostRelations.filter(rel => !!rel.sourcePost)
  const targetPostRelations = post.targetPostRelations.filter(rel => (rel.sourcePostId === post._id && !!rel.targetPost))

  const totalRelatedQuestionCount = sourcePostRelations.length + targetPostRelations.length
  
  const showParentLabel = sourcePostRelations.length > 0
  const showSubQuestionLabel = (sourcePostRelations.length > 0) && (targetPostRelations.length > 0)
  
  if (!totalRelatedQuestionCount) return null

  return (
    <div className={classes.root}>

      {(totalRelatedQuestionCount > 0) && <SectionTitle title={`${totalRelatedQuestionCount} Related Questions`} />}
      
      {showParentLabel && <div className={classNames("type-body2", classes.header)}>Parent Question{(sourcePostRelations.length > 1) && "s"}</div>}
      {sourcePostRelations.map((rel, i) => rel.sourcePost && 
        <PostsItem
          key={rel._id}
          post={rel.sourcePost}
          index={i}
        />
      )}
      {showSubQuestionLabel && <div className={classNames("type-body2", classes.header)}>Sub-Questions</div>}
      {targetPostRelations.map((rel, i) => {
        const parentQuestionId = rel.targetPostId;
        const subQuestionTargetPostRelations = post.targetPostRelations.filter(rel => rel.sourcePostId === parentQuestionId);
        const showSubQuestions = subQuestionTargetPostRelations.length >= 1;
        if (!rel.targetPost) return null
        return (
          <div key={rel._id} className={classes.subQuestion} >
            <PostsItem 
              post={rel.targetPost} 
              index={i}
              showPostedAt={false}
              showIcons={false}
              showBottomBorder={!showSubQuestions}
              defaultToShowComments={true}
            />
            {showSubQuestions && <div className={classes.subSubQuestions}>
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



