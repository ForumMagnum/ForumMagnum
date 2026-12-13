import type { ForumTypeString } from '@/lib/instanceSettings';
import React from 'react';
import classNames from 'classnames';
import { useLocation } from '../../../lib/routeUtil';
import { forumSelect } from '../../../lib/forumTypeUtils';
import TabNavigationSubItem from "./TabNavigationSubItem";
import TabNavigationCompressedItem from "./TabNavigationCompressedItem";
import { useTabNavigationMenuContext } from './TabNavigationMenuContext';
import LWTooltip from "../LWTooltip";
import { MenuItemLink } from "../Menus";
import { defineStyles, useStyles } from '@/components/hooks/useStyles';

export const iconWidth = 30

const getIconTransform = (forumType: ForumTypeString) => forumSelect({
  LessWrong: "scale(0.8)",
  EAForum: "scale(0.7)",
  default: undefined,
}, forumType);

const styles = defineStyles('TabNavigationItem', (theme: ThemeType) => ({
  selected: {
    '& $icon': {
      opacity: 1,
    },
    '& $navText': {
      color: theme.palette.grey[900],
      fontWeight: 600,
    },
  },
  menuItem: {
    width: 190,
  },
  navButton: {
    '&:hover': {
      opacity: 0.6,
      backgroundColor: 'transparent'
    },
    color: theme.palette.grey[800],
    ...(theme.forumType === "LessWrong"
      ? {
        paddingTop: 8,
        paddingBottom: 8,
        paddingLeft: 16,
        paddingRight: 16,
      } : {
        padding: "10px 16px",
      }
    ),
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
    flexDirection: "row",
  },
  subItemOverride: {
    paddingTop: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    paddingRight: 0,
    '&:hover': {
      backgroundColor: 'transparent'
    }
  },
  icon: {
    opacity: .5,
    width: iconWidth,
    height: 24,
    marginRight: 16,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    "& svg": {
      width: iconWidth,
      height: iconWidth,
      fill: "currentColor",
      color: theme.palette.icon.navigationSidebarIcon,
      transform: getIconTransform(theme.forumType),
    }
  },
  iconOnlyIcon: {
    marginRight: 0,
  },
  iconOnlyMode: {
    width: "100%",
    minWidth: 0,
    height: "auto",
    whiteSpace: "normal",
    overflow: "visible",
    textOverflow: "unset",
    justifyContent: "center",
    paddingLeft: 0,
    paddingRight: 0,
    flexDirection: "column",
    gap: 4,
    textAlign: "center",
    '&:hover': {
      backgroundColor: 'transparent',
    }
  },
  navText: {
    ...theme.typography.body2,
    color: "inherit",
    ...(theme.dark && {
      color: theme.palette.text.bannerAdOverlay,
    }),
    textTransform: "none !important",
  },
  iconOnlyNavText: {
    fontSize: 11,
    lineHeight: "16px",
    color: theme.palette.grey[600],
    marginBottom: 4,
    textAlign: "center",
  },
}));

interface TabNavigationItemProps {
  id: string,
  title: string,
  shortTitle?: string,
  link: string,
  icon?: React.ReactNode,
  compactIcon?: React.ReactNode,
  tooltip?: React.ReactNode,
  subItem?: boolean,
}

const TabNavigationItem = ({id, title, shortTitle, link, icon, compactIcon, tooltip, subItem}: TabNavigationItemProps) => {
  const classes = useStyles(styles);
  const {pathname} = useLocation();
  const {variant, onClickItem} = useTabNavigationMenuContext();

  // Due to an issue with using anchor tags, we use react-router links, even for
  // external links, we just use window.open to actuate the link.
  const handleClick = (e: React.MouseEvent) => {
    const externalLink = /https?:\/\//.test(link);
    if (externalLink) {
      e.preventDefault();
      window.open(link, '_blank')?.focus();
    }
    onClickItem(id);
  };

  const isFullMenu = variant === 'full';
  const displayedIcon = isFullMenu ? icon : (compactIcon ?? icon);
  if (!isFullMenu && !displayedIcon) {
    return null;
  }
  if (variant === 'compressed') {
    return <TabNavigationCompressedItem
      id={id}
      link={link}
      icon={displayedIcon}
      tooltip={tooltip}
      onClick={handleClick}
    />;
  }

  const iconOnlyMode = variant === 'iconOnly';
  const navTitle = iconOnlyMode ? (shortTitle ?? title) : title;
  const isSelected = pathname === link;
  const showAsSubItem = subItem && !iconOnlyMode;

  return <LWTooltip
    placement='right-start'
    title={tooltip || navTitle}
  >
    <MenuItemLink
      onClick={handleClick}
      // We tried making this [the 'component' of the underlying material-UI
      // MenuItem component] a function that return an a tag once. It made the
      // entire sidebar fail on iOS. True story.
      to={link}
      className={classNames(classes.menuItem, {
        [classes.navButton]: !subItem,
        [classes.selected]: isSelected,
        [classes.subItemOverride]: showAsSubItem,
        [classes.iconOnlyMode]: iconOnlyMode,
      })}
      disableTouchRipple
    >
      {displayedIcon && <span className={classNames(classes.icon, {
        [classes.iconOnlyIcon]: iconOnlyMode,
      })}>
        {displayedIcon}
      </span>}
      {showAsSubItem
        ? <TabNavigationSubItem>{navTitle}</TabNavigationSubItem>
        : <span className={classNames(classes.navText, {
          [classes.iconOnlyNavText]: iconOnlyMode,
        })}>
          {navTitle}
        </span>
      }
    </MenuItemLink>
  </LWTooltip>
}

export default TabNavigationItem;


