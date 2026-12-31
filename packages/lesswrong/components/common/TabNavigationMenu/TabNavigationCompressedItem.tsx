import React from 'react';
import classNames from 'classnames';
import LWTooltip from "../LWTooltip";
import { MenuItemLink } from "../Menus";

const TabNavigationCompressedItem = ({id, link, icon, tooltip, onClick}: {
  id: string,
  link: string,
  icon: React.ReactNode,
  tooltip?: React.ReactNode,
  onClick: (event: React.MouseEvent) => void,
}) => {
  return <LWTooltip placement='right-start' title={tooltip || ''}>
    <MenuItemLink
      onClick={onClick}
      to={link}
    >
      <span
        className={classNames(
          "block size-[23px] opacity-60 [&_svg]:size-[23px] [&_svg]:fill-current",
          id === 'home' && "[&_svg]:relative [&_svg]:-top-px",
        )}
      >
        {icon}
      </span>
    </MenuItemLink>
  </LWTooltip>;
}

export default TabNavigationCompressedItem;


