import classNames from 'classnames';
import React from 'react';
import { Typography } from "./Typography";
import { isIfAnyoneBuildsItFrontPage } from '../seasonal/styles';
import { useStyles } from '../hooks/useStyles';
import { defineStyles } from '../hooks/defineStyles';

// The space on each side of a bullet is --separator-bullet-spacing
export const separatorBulletStyles = defineStyles("SeparatorBullets", () => ({
  root: {
    '& > *': {
      marginBottom: 8,
      '&:after': {
        content: '"•"',
        marginLeft: 'var(--separator-bullet-spacing, 16px)',
        marginRight: 'var(--separator-bullet-spacing, 16px)',
      },
      // Each child of the sectionFooter has a bullet divider, except for the last one.
      '&:last-child': {
        '&:after': {
          content: '""',
          margin:0,
        }
      },
    },
  },
  // For the first child, if it fills the space to the left of the others
  leftContent: {
    flexGrow: 1,
    display: "flex",
    '&&:after': {
      content: '""'
    },
  },
}));

const styles = defineStyles("SectionFooter", (theme: ThemeType) => ({
  root: {
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 8,
    marginRight: 4,
    marginLeft: 4,
    color: theme.palette.lwTertiary.main,
    ...isIfAnyoneBuildsItFrontPage({
      color: theme.palette.text.bannerAdOverlay,
    }),
    flexWrap: "wrap",
  }
}))

const SectionFooter = ({ children, className }: {
  children: React.ReactNode,
  className?: string,
}) => {
  const classes = useStyles(styles);
  const separatorBulletClasses = useStyles(separatorBulletStyles);
  return (
    <Typography variant="body2" className={classNames(separatorBulletClasses.root, classes.root, className)}>
      { children }
    </Typography>
  )
}

export default SectionFooter;
