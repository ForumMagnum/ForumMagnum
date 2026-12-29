import React from 'react';
import classNames from 'classnames'
import { iconWidth } from './TabNavigationItem'
import { TAB_NAVIGATION_MENU_WIDTH } from './TabNavigationMenu';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const iconPadding = (theme: ThemeType) => iconWidth + 16;

const styles = defineStyles("TabNavigationSubItem", (theme: ThemeType) => ({
  root: {
    display: "block",
    paddingBottom: 8,
    // padding reflects how large an icon+padding is
    paddingLeft: 16 + iconPadding(theme),
    color: `light-dark(${theme.palette.grey[700]},${theme.palette.text.bannerAdOverlay})`,
    width:
      TAB_NAVIGATION_MENU_WIDTH - // base width
      (16 + (iconWidth + 16)) - // paddingLeft,
      16, // leave some space on the right,
    fontSize: "1rem",
    whiteSpace: "nowrap",
    overflow: "hidden",
    '&:hover': {
      color: theme.palette.grey[900],
    },
    boxSizing: "content-box"
  }
}))

const TabNavigationSubItem = ({children, className}: {
  children?: React.ReactNode,
  className?: string,
}) => {
  const classes = useStyles(styles);
  return <div className={classNames("type-body2", classes.root, className)}>
    {children}
  </div>
}

export default TabNavigationSubItem;


