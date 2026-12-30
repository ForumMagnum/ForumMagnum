import React from 'react';
import classNames from 'classnames';
import { StandardProps } from '..';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { Typography } from '@/components/common/Typography';

export interface InputAdornmentProps
  extends StandardProps<React.HTMLAttributes<HTMLDivElement>, InputAdornmentClassKey> {
  disableTypography?: boolean;
  position: 'start' | 'end';
  variant?: "standard"|"outline"|"filled";
  children?: React.ReactNode
}

export type InputAdornmentClassKey = 'root' | 'positionStart' | 'positionEnd' | 'filled';

export const styles = defineStyles("MuiInputAdornment", theme => ({
  /* Styles applied to the root element. */
  root: {
    display: 'flex',
    height: '0.01em', // Fix IE 11 flexbox alignment. To remove at some point.
    maxHeight: '2em',
    alignItems: 'center',
  },
  /* Styles applied to the root element if `variant="filled"` */
  filled: {
    '&$positionStart': {
      marginTop: 16,
    },
  },
  /* Styles applied to the root element if `position="start"`. */
  positionStart: {
    marginRight: 8,
  },
  /* Styles applied to the root element if `position="end"`. */
  positionEnd: {
    marginLeft: 8,
  },
  typography: {
    // Doubled to override the `type-body1` class that Typography adds, because
    // Tailwind's stylesheet comes after this one
    '&&': {
      color: theme.palette.text.secondary,
    },
  },
}), {stylePriority: -10});

export function InputAdornment(props: InputAdornmentProps) {
  const {
    children,
    className,
    disableTypography=false,
    position,
    variant,
    ...other
  } = props;
  const classes = useStyles(styles, props.classes);

  return (
    <div
      className={classNames(
        classes.root,
        {
          [classes.filled]: variant === 'filled',
          [classes.positionStart]: position === 'start',
          [classes.positionEnd]: position === 'end',
        },
        className,
      )}
      {...other}
    >
      {typeof children === 'string' && !disableTypography ? (
        <Typography className={classes.typography} variant="body1">{children}</Typography>
      ) : (
        children
      )}
    </div>
  );
}

export default InputAdornment;
