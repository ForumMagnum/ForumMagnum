import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import type { StandardProps } from '..';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

export interface CardContentProps
  extends StandardProps<React.HTMLAttributes<HTMLDivElement>, CardContentClassKey> {
}

export type CardContentClassKey = 'root';

export const styles = defineStyles("MuiCardContent", theme => ({
  /* Styles applied to the root element. */
  root: {
    paddingLeft: 16,
    paddingRight: 16,
    paddingTop: 16,
    paddingBottom: 16,
    '&:last-child': {
      paddingBottom: 24,
    },
    [breakpoints.up('sm')]: {
      paddingLeft: 24,
      paddingRight: 24,
    },
  },
}), {stylePriority: -10});

function CardContent(props: CardContentProps) {
  const { classes: classesOverride, className, ...other } = props;
  const classes = useStyles(styles, classesOverride);

  return <div className={classNames(classes.root, className)} {...other} />;
}

export default CardContent;
