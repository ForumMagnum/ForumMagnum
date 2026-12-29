import React from 'react';
import classNames from 'classnames';
import { Typography } from "../common/Typography";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles('PostsNoResults', (theme: ThemeType) => ({
  root: {
    marginLeft: 8,
    color: theme.palette.grey[500],
  }
}));

const PostsNoResults = () => {
  const classes = useStyles(styles);
  return <Typography variant="body2" className={classNames("italic", classes.root)}>
    No posts to display.
  </Typography>;
};

export default PostsNoResults;



