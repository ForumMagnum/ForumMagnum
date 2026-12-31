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
import { usePreloadPost } from '@/components/hooks/usePreloadPost';

export const iconWidth = 30

const getIconTransform = (forumType: ForumTypeString) => forumSelect({
  LessWrong: "scale(0.8)",
  EAForum: "scale(0.7)",
  default: undefined,
}, forumType);

const styles = defineStyles('TabNavigationItem', (theme: ThemeType) => ({
  selected: {
    '& $navText': {
      fontWeight: 600,
    },
  },
  menuItem: {
    width: 190,
    '&:hover': {
      opacity: 1,
    },
    '&:hover, &$selected': {
      '& $icon': {
        opacity: 1,
      },
      '& $navText': {
        color: theme.palette.grey[900],
      },
    },
  },
  navButton: {
    '&:hover': {
      backgroundColor: 'transparent'
    },
    color: theme.palette.grey[800],
    ...(theme.forumType === "LessWrong"
      ? {
        paddingTop: 7,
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
    opacity: .3,
    width: iconWidth,
    height: 28,
    marginRight: 16,
    display: "inline",
    "& svg": {
      fill: "currentColor",
      color: theme.palette.icon.navigationSidebarIcon,
      transform: getIconTransform(theme.forumType),
    }
  },
  iconOnlyIcon: {
    marginRight: 0,
    marginLeft: 17,
    width: "100%",
    display: "flex",
    justifyContent: "center",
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
    gap: 3,
    textAlign: "center",
    '&:hover': {
      backgroundColor: 'transparent',
    }
  },
  selectedIcon: {
    "& svg": {
},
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
    fontSize: 10,
    color: theme.palette.grey[600],
    marginBottom: 8,
    marginLeft: 17,
    textAlign: "center",
  },
  homeIcon: {
    '& svg': {
      height: 29,
      position: "relative",
      top: -1,
    }
  },
  tooltip: {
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
  /** If the link goes to a page that shows a post, the ID of that post, which is preloaded on hover */
  postId?: string,
}

const TabNavigationItem = ({id, title, shortTitle, link, icon, compactIcon, tooltip, subItem, postId}: TabNavigationItemProps) => {
  const classes = useStyles(styles);
  const {pathname} = useLocation();
  const {variant, onClickItem} = useTabNavigationMenuContext();
  const preloadPost = usePreloadPost();
  const handleMouseEnter = postId ? () => preloadPost(postId) : undefined;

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
      onMouseEnter={handleMouseEnter}
    />;
  }

  const iconOnlyMode = variant === 'iconOnly';
  const navTitle = iconOnlyMode ? (shortTitle ?? title) : title;
  const isSelected = pathname === link;
  const showAsSubItem = subItem && !iconOnlyMode;

  return <LWTooltip
    placement='right-start'
    title={tooltip || navTitle}
    className={classes.tooltip}
  >
    <MenuItemLink
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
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
        [classes.selectedIcon]: isSelected,
        [classes.homeIcon]: id === 'home',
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


