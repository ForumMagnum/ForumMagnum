import React from 'react';
import classNames from 'classnames';
import { useLocation } from '../../lib/routeUtil';
import { CommentTreeNode } from '../../lib/utils/unflatten';
import Answer from "./Answer";
import SectionTitle from "../common/SectionTitle";
import AnswersSorting from "./AnswersSorting";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles('AnswersList', (theme: ThemeType) => ({
  root: {
    width: 650 + (32),
    [breakpoints.down('md')]: {
      width: "unset"
    }
  },
  answersList: {
    marginTop: 16,
    marginBottom: 40,
    paddingBottom: 16,
  },
  answersSorting:{
    color: theme.palette.text.secondary
  },
  loading: {
    opacity: .5,
  },
}))

const AnswersList = ({post, answersTree}: {
  post: PostsList,
  answersTree: CommentTreeNode<CommentsList>[],
}) => {
  const classes = useStyles(styles);
  const location = useLocation();
  const { query } = location;
  if (answersTree?.length) {
    return <div className={classes.root}>
      <SectionTitle title={
        <div><span>{ answersTree.length } Answers </span>
        <span className={classNames("type-body1", classes.answersSorting)}>sorted by <AnswersSorting post={post}/></span>
      </div>}/>

      <div className={classes.answersList}>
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


