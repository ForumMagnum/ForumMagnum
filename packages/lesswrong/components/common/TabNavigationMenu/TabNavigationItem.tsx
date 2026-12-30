import React from 'react';
import { useForumType } from '@/components/hooks/useForumType';
import classNames from 'classnames';
import { useLocation } from '../../../lib/routeUtil';
import TabNavigationSubItem from "./TabNavigationSubItem";
import TabNavigationCompressedItem from "./TabNavigationCompressedItem";
import { useTabNavigationMenuContext } from './TabNavigationMenuContext';
import LWTooltip from "../LWTooltip";
import { MenuItemLink } from "../Menus";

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
  const { isAF } = useForumType();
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
      className={classNames(
        "group/menu-item hover:opacity-100 [&.TabNavigationItem-selected]:[&_.TabNavigationItem-icon]:opacity-100 [&.TabNavigationItem-selected]:[&_.TabNavigationItem-navText]:text-grey-900",
        iconOnlyMode ? "h-auto w-full min-w-0 flex-col justify-center! gap-[3px] overflow-visible px-0! text-center! text-clip whitespace-normal hover:bg-transparent" : "w-[190px]!",
        !subItem && "flex items-center text-grey-800 hover:bg-transparent",
        !subItem && !showAsSubItem && !iconOnlyMode && "px-4",
        !subItem && !iconOnlyMode && "flex-row justify-start",
        !subItem && !isAF && !showAsSubItem && "pt-[7px] pb-2",
        !subItem && isAF && !showAsSubItem && "py-2.5!",
        isSelected && "TabNavigationItem-selected",
        showAsSubItem && "p-0! hover:bg-transparent",
      )}
      disableTouchRipple
    >
      {displayedIcon && <span className={classNames(
        "TabNavigationItem-icon h-7 opacity-30 group-hover/menu-item:opacity-100 [&_svg]:fill-current [&_svg]:text-max-intensity",
        iconOnlyMode ? "mr-0 ml-[17px] flex w-full justify-center" : "mr-4 inline w-[30px]",
        !isAF && "[&_svg]:scale-80",
        id === 'home' && "[&_svg]:relative [&_svg]:-top-px [&_svg]:h-[29px]",
      )}>
        {displayedIcon}
      </span>}
      {showAsSubItem
        ? <TabNavigationSubItem>{navTitle}</TabNavigationSubItem>
        : <span className={classNames(
          "TabNavigationItem-navText type-body2 normal-case! group-hover/menu-item:text-grey-900",
          iconOnlyMode ? "mb-2 ml-[17px] text-center text-[10px] text-grey-600" : "text-inherit dark:text-grey-1000",
          isSelected && "font-semibold",
        )}>
          {navTitle}
        </span>
      }
    </MenuItemLink>
  </LWTooltip>
}

export default TabNavigationItem;
