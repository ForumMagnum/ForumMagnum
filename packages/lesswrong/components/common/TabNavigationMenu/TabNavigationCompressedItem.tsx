import React from 'react';
import classNames from 'classnames';
import LWTooltip from "../LWTooltip";
import { MenuItemLink } from "../Menus";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const compressedIconSize = 23

const styles = defineStyles("TabNavigationCompressedItem", (theme: ThemeType) => ({
  icon: {
    display: "block",
    opacity: .6,
    width: compressedIconSize,
    height: compressedIconSize,
    '& svg': {
      fill: "currentColor",
      width: compressedIconSize,
      height: compressedIconSize,
    }
  },
  navText: {
    ...theme.typography.body2,
    color: theme.palette.grey[700],
    fontSize: '.8rem',
  },
  homeIcon: {
    '& svg': {
      position: "relative",
      top: -1,
    }
  },
}))

const TabNavigationCompressedItem = ({id, link, icon, tooltip, onClick}: {
  id: string,
  link: string,
  icon: React.ReactNode,
  tooltip?: React.ReactNode,
  onClick: (event: React.MouseEvent) => void,
}) => {
  const classes = useStyles(styles);
  return <LWTooltip placement='right-start' title={tooltip || ''}>
    <MenuItemLink
      onClick={onClick}
      to={link}
    >
      <span
        className={classNames(classes.icon, {[classes.homeIcon]: id === 'home'})}
      >
        {icon}
      </span>
    </MenuItemLink>
  </LWTooltip>;
}

export default TabNavigationCompressedItem;


