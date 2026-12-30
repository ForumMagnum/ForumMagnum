import React, { type CSSProperties } from 'react';
import classNames from 'classnames';
import { useForumType } from '@/components/hooks/useForumType';

type PaperElevation = 0|1|2|6|8|16|24|"lwCard";

const ELEVATION_CLASSES: Record<PaperElevation, string> = {
  0: "shadow-none",
  1: "shadow-[0_1px_3px_0_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_1px_1px_0_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_2px_1px_-1px_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))] dark:shadow-none",
  2: "MuiPaper-elevation2 shadow-[0_1px_5px_0_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_2px_2px_0_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_3px_1px_-2px_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))] dark:shadow-none",
  6: "shadow-[0_3px_5px_-1px_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_6px_10px_0_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_1px_18px_0_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))] dark:shadow-none",
  8: "shadow-[0_5px_5px_-3px_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_8px_10px_1px_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_3px_14px_2px_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))] dark:shadow-none",
  16: "shadow-[0_8px_10px_-5px_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_16px_24px_2px_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_6px_30px_5px_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))] dark:shadow-none",
  24: "shadow-[0_11px_15px_-7px_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_24px_38px_3px_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_9px_46px_8px_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))] dark:shadow-none",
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
