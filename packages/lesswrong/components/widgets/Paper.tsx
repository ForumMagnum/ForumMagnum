import React, { type CSSProperties } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';
import { useForumType } from '@/components/hooks/useForumType';

const styles = defineStyles("MuiPaper", (theme: ThemeType) => {
  const elevations: Record<`elevation${number}`, CSSProperties> = {};
  theme.shadows.forEach((shadow, index) => {
    elevations[`elevation${index}`] = {
      boxShadow: shadow,
      
      ...(theme.dark && {
        boxShadow: "none",
      }),
    };
  });

  return Object.assign({
    /* Styles applied to the root element. */
    root: {
      backgroundColor: theme.palette.background.paper,
    },
    rounded: {
      borderRadius: 4,
    },
  }, elevations);
}, {stylePriority: -1})

export type MuiPaperStyles = typeof styles;

/**
 * A card with a border and a drop shadow. Based on the material-UI <Paper>
 * component.
 */
export const Paper = ({elevation=2, square=false, className, nodeRef, style, children}: {
  elevation?: number,
  square?: boolean,
  className?: string,
  nodeRef?: React.Ref<HTMLDivElement|null>,
  style?: CSSProperties,
  children?: React.ReactNode
}) => {
  const classes = useStyles(styles);
  return <div
    className={classNames(
      classes.root,
      !square && classes.rounded,
      classes[`elevation${elevation}`],
      className,
    )} style={style}
    ref={nodeRef}
  >
    {children}
  </div>
}

const cardStyles = defineStyles("Card", (theme) => ({
  root: {
    overflow: "hidden",
  },
  lw: {
    borderRadius: 1,
    boxShadow: theme.palette.boxShadow.lwCard,
  },
}));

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
  const classes = useStyles(cardStyles);
  return <Paper
    elevation={raised ? 8 : 1}
    className={classNames(classes.root, { [classes.lw]: isLW }, className)}
    style={style}
  >
    {children}
  </Paper>
}
