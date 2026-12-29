import React from 'react';
import LWTooltip from "../common/LWTooltip";
import { defineStyles } from '../hooks/defineStyles';
import { useStyles } from '../hooks/useStyles';
import { useCommentBodyClassName } from '@/components/common/ContentStyles';
import classNames from 'classnames';

const styles = defineStyles("GlossaryEditFormNewPost", (theme: ThemeType) => ({
  root: {
    marginTop: -8,
    marginBottom: -8,
    color: theme.palette.grey[500],
    textWrap: 'pretty',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    marginRight: 10,
    color: theme.palette.grey[900],
    fontSize: '1.25rem'
  }
}));

export const GlossaryEditFormNewPost = () => {
  const classes = useStyles(styles);
  const commentBodyClassName = useCommentBodyClassName();
  const tooltipTitle = <div>If you've saved this post once,<br/>you can add terms to the glossary</div>
  return <div className={classNames(commentBodyClassName, classes.root)}>
    <LWTooltip title={tooltipTitle}>
      <span className={classes.title}>Glossary [Beta]</span> 
    </LWTooltip>
    <LWTooltip title={tooltipTitle}>
      <span>Available after saving once</span>
    </LWTooltip>
  </div>;
}

export default GlossaryEditFormNewPost;


