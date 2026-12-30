import React from 'react';
import { useLocation } from '../../lib/routeUtil';
import { CommentTreeNode } from '../../lib/utils/unflatten';
import Answer from "./Answer";
import SectionTitle from "../common/SectionTitle";
import AnswersSorting from "./AnswersSorting";

const AnswersList = ({post, answersTree}: {
  post: PostsList,
  answersTree: CommentTreeNode<CommentsList>[],
}) => {
  const location = useLocation();
  const { query } = location;
  if (answersTree?.length) {
    return <div className="w-post-column max-lg:w-auto">
      <SectionTitle title={
        <div><span>{ answersTree.length } Answers </span>
        <span className="type-body1 text-secondary">sorted by <AnswersSorting post={post}/></span>
      </div>}/>

      <div className="mt-4 mb-10 pb-4">
        { answersTree.map((answerNode, i) => {
          return <Answer
            key={answerNode.item._id}
            comment={answerNode.item}
            post={post}
            childComments={answerNode.children}
          />
          })
        }
      </div>
    </div>
  } else {
    return null
  }
};

export default AnswersList;


