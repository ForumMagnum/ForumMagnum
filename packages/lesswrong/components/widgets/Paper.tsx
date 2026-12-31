import React, { type CSSProperties } from 'react';
import classNames from 'classnames';
import { useForumType } from '@/components/hooks/useForumType';

type PaperElevation = 0|1|2|6|8|16|24|"lwCard";

const ELEVATION_CLASSES: Record<PaperElevation, string> = {
  0: "shadow-none",
  1: "shadow-elevation-1 dark:shadow-none",
  2: "MuiPaper-elevation2 shadow-elevation-2 dark:shadow-none",
  6: "shadow-elevation-6 dark:shadow-none",
  8: "shadow-elevation-8 dark:shadow-none",
  16: "shadow-elevation-16 dark:shadow-none",
  24: "shadow-elevation-24 dark:shadow-none",
  lwCard: "shadow-lw-card",
};

/**
 * A card with a border and a drop shadow. Based on the material-UI <Paper>
 * component.
 */
export const Paper = ({elevation=2, square=false, className, nodeRef, style, children}: {
  elevation?: PaperElevation,
  square?: boolean,
  className?: string,
  nodeRef?: React.Ref<HTMLDivElement|null>,
  style?: CSSProperties,
  children?: React.ReactNode
}) => {
  return <div
    className={classNames(ELEVATION_CLASSES[elevation], "bg-paper", !square && "rounded-[4px]", className)} style={style}
    ref={nodeRef}
  >
    {children}
  </div>
}

/**
 * A simple wrapper around <Paper>, with a different default elevation. Based
 * on the material-UI <Card> component.
 */
export const Card = ({raised=false, className, style, children}: {
  raised?: boolean
  className?: string
  style?: CSSProperties,
  children?: React.ReactNode
}) => {
  const { isLW } = useForumType();
  const defaultElevation = raised ? 8 : 1;
  return <Paper
    elevation={isLW ? "lwCard" : defaultElevation}
    square={isLW}
    className={classNames("overflow-hidden", isLW && "rounded-[1px]", className)}
    style={style}
  >
    {children}
  </Paper>
}
