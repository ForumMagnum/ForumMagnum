import React from 'react';
import classNames from 'classnames';
import { defineStyles } from '../hooks/defineStyles';
import { useStyles } from '../hooks/useStyles';

const styles = defineStyles("BetaTag", (theme: ThemeType) => ({
  root: {
    paddingLeft: 4,
    fontSize: ".9rem",
    color: theme.palette.grey[600],
  }
}));

const BetaTag = () => {
  const classes = useStyles(styles);
  return <span className={classNames("type-body2 type-comment", classes.root)}>[Beta]</span>
}

export default BetaTag;


