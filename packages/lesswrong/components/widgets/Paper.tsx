import React, { type CSSProperties } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';
import { useForumType } from '@/components/hooks/useForumType';

type PaperElevation = 0|1|2|6|8|16|24;

const elevationStyles = (theme: ThemeType, elevation: PaperElevation) => ({
  boxShadow: theme.dark ? "none" : theme.shadows[elevation],
});

const styles = defineStyles("MuiPaper", (theme: ThemeType) => ({
  /* Styles applied to the root element. */
  root: {
    backgroundColor: theme.palette.background.paper,
  },
  rounded: {
    borderRadius: 4,
  },
  elevation0: elevationStyles(theme, 0),
  elevation1: elevationStyles(theme, 1),
  elevation2: elevationStyles(theme, 2),
  elevation6: elevationStyles(theme, 6),
  elevation8: elevationStyles(theme, 8),
  elevation16: elevationStyles(theme, 16),
  elevation24: elevationStyles(theme, 24),
}), {stylePriority: -1})

export type MuiPaperStyles = typeof styles;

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
