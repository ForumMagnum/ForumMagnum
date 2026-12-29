import React from 'react';
import classNames from 'classnames'
import { iconWidth } from './TabNavigationItem'
import { TAB_NAVIGATION_MENU_WIDTH } from './TabNavigationMenu';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("TabNavigationSubItem", (theme: ThemeType) => ({
  root: {
    display: "block",
    paddingBottom: 8,
    // padding reflects how large an icon+padding is
    paddingLeft: 16 + (iconWidth + 16),
    color: `light-dark(${theme.palette.grey[700]},${theme.palette.grey[1000]})`,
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


