import React, { FC, ReactElement, MouseEvent, PropsWithChildren, ReactNode } from "react";
import ForumIcon, { ForumIconName } from "../common/ForumIcon";
import ListItemIcon from "@/lib/vendor/@material-ui/core/src/ListItemIcon";
import { Link } from "../../lib/reactRouterWrapper";
import type { HashLinkProps } from "../common/HashLink";
import { MenuItem } from "../common/Menus";
import Loading from "../vulcan-core/Loading";
import LWTooltip from "../common/LWTooltip";

const DummyWrapper: FC<PropsWithChildren<{className?: string}>> = ({className, children}) =>
  <div className={className}>{children}</div>;

const RawLink: FC<PropsWithChildren<{
  to: string,
  className?: string,
}>> = ({to, className, children}) => (
  <a href={to} className={className}>
    {children}
  </a>
);

/**
 * Dropdown item, for use in menus such as the triple-dot menus on posts
 * and comments. Note that menus are positioned based on size immediately
 * after opening, so you should avoid loading states that make menu items
 * significantly narrower than they will be when loaded.
 */
export const DropdownItem = ({
  title,
  sideMessage,
  onClick,
  to,
  icon,
  iconClassName,
  reserveIconSpace,
  menuItemClassName,
  afterIcon,
  tooltip,
  disabled,
  loading,
  rawLink,
}: {
  title: ReactNode,
  sideMessage?: string,
  icon?: ForumIconName | (() => ReactElement),
  iconClassName?: string,
  reserveIconSpace?: boolean,
  menuItemClassName?: string,
  afterIcon?: ForumIconName | (() => ReactElement),
  tooltip?: string,
  disabled?: boolean,
  /**
   * Replaces the menu item with a loading indicator. This should ONLY be used
   * to indicate an action is in progress, that started after the menu has
   * already opened; if the contents of a menu start out in a loading state,
   * then its width will change and this may lead to it being awkwardly partly
   * off-screen. */
  loading?: boolean,
  rawLink?: boolean,
  onClick?: (event: MouseEvent) => void | Promise<void>,
  to?: HashLinkProps["to"],
}) => {
  const LinkWrapper = to ? rawLink ? RawLink : Link : DummyWrapper;
  const TooltipWrapper = tooltip ? LWTooltip : DummyWrapper;
  return (
    <LinkWrapper to={to!} className="hover:opacity-100">
      <TooltipWrapper title={tooltip!} className="block">
        <MenuItem
          onClick={onClick}
          disabled={disabled}
          className={menuItemClassName}
        >
          {loading &&
            <ListItemIcon>
              <Loading />
            </ListItemIcon>
          }
          {!loading && <>
            {icon && <ListItemIcon>
              {typeof icon === "string"
                ? <ForumIcon icon={icon} className={iconClassName} />
                : icon()
              }
            </ListItemIcon>}
            {!icon && reserveIconSpace && <ListItemIcon>
              <span className="w-6" />
            </ListItemIcon>}
            <span className="grow overflow-x-clip text-ellipsis">{title}</span>
            {typeof afterIcon === "string"
              ? <ForumIcon icon={afterIcon} className="ml-2 text-grey-600 [--icon-size:16px]" />
              : afterIcon?.()
            }
            {sideMessage &&
              <div className="absolute top-3 right-3 text-dim40 max-sm:hidden">
                {sideMessage}
              </div>
            }
          </>}
        </MenuItem>
      </TooltipWrapper>
    </LinkWrapper>
  );
}

export default DropdownItem;
