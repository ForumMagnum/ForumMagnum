'use client';

import React, { RefObject } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';

export const styles = defineStyles("MuiSvgIcon", () => ({
  root: {
    userSelect: 'none',
    width: '1em',
    height: '1em',
    display: 'inline-block',
    fill: 'currentColor',
    flexShrink: 0,
    fontSize: 24,
    transition: 'fill 200ms cubic-bezier(0.4, 0, 0.2, 1) 0ms',
  },
}), {stylePriority: -10});

export type MuiSvgIconStyles = typeof styles;

function SvgIcon(props: {
  className?: string
  viewBox?: string
  nodeRef?: RefObject<SVGSVGElement|null>,
} & React.SVGProps<SVGSVGElement>) {
  const classes = useStyles(styles);
  const {
    className,
    viewBox='0 0 24 24',
    nodeRef,
    ...other
  } = props;

  return <svg
    className={classNames(
      classes.root,
      className,
    )}
    focusable="false"
    viewBox={viewBox}
    aria-hidden={'true'}
    role={'presentation'}
    ref={nodeRef}
    {...other}
  />
}

export default SvgIcon;
