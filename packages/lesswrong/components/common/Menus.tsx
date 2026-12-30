import React from 'react';
import { useForumType } from '@/components/hooks/useForumType';
import { Link } from '../../lib/reactRouterWrapper';
import classNames from 'classnames';
import ButtonBase from '@/lib/vendor/@material-ui/core/src/ButtonBase';

const ROOT_CLASSES = "box-content h-6 w-auto truncate px-4 font-normal";
const LIST_ROOT_CLASSES = "relative flex items-center justify-start text-left no-underline transition-[background-color] duration-150 ease-standard hover:bg-grey-alpha/10 hover:no-underline [@media_(hover:none)]:hover:bg-transparent";

export const MenuItem = ({value, disabled, disableRipple, dense, onClick, className, children}: {
  value?: string|number,
  disabled?: boolean,
  disableRipple?: boolean,
  dense?: boolean
  onClick?: (event: React.MouseEvent) => void,
  className?: string,
  children: React.ReactNode,
}) => {
  const { isAF } = useForumType();
  return <ButtonBase
    className={classNames(
      ROOT_CLASSES,
      LIST_ROOT_CLASSES,
      className,
      isAF ? "font-serif text-[15px] leading-[1.5em] text-grey-600" : "py-2 font-sans text-[14.3px] leading-[1.1em] text-grey-800",
      isAF && !dense && "py-3",
      dense && "py-2",
      disabled && "opacity-50",
    )}
    disabled={disabled}
    disableRipple={disableRipple}
    onClick={onClick}
    value={value}
    component={'li'}
  >
    {children}
  </ButtonBase>;
}

export const MenuItemLink = ({to, className, disabled, disableTouchRipple, onClick, children}: {
  to: string,
  className?: string,
  disabled?: boolean,
  disableTouchRipple?: boolean,
  onClick?: (event: React.MouseEvent) => void,
  children: React.ReactNode,
}) => {
  const { isAF } = useForumType();
  const ButtonBaseUntyped: any = ButtonBase

  return <ButtonBaseUntyped
    className={classNames(
      ROOT_CLASSES,
      LIST_ROOT_CLASSES,
      isAF ? "py-3 font-serif text-[15px] leading-[1.5em] text-grey-600" : "py-2 font-sans text-[14.3px] leading-[1.1em] text-grey-800",
      disabled && "opacity-50",
      className,
    )}
    disabled={disabled}
    disableTouchRipple={disableTouchRipple}
    onClick={onClick}
    component={Link}
    to={to}
  >
    {children}
  </ButtonBaseUntyped>;
}


