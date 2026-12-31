import React from 'react';
import { useForumType } from '@/components/hooks/useForumType';
import { Link } from '../../lib/reactRouterWrapper';
import classNames from 'classnames';
import ButtonBase from '@/lib/vendor/@material-ui/core/src/ButtonBase';

const getMenuItemClasses = ({isAF, dense, disabled}: {
  isAF: boolean,
  dense?: boolean,
  disabled?: boolean,
}) => classNames(
  "relative box-content flex h-6 w-auto items-center justify-start truncate px-4 text-left font-normal no-underline transition-[background-color] duration-150 ease-standard hover:bg-grey-alpha/10 hover:no-underline [@media_(hover:none)]:hover:bg-transparent",
  isAF ? "font-serif text-[15px] leading-[1.5em] text-grey-600" : "font-sans text-[14.3px] leading-[1.1em] text-grey-800",
  isAF && !dense ? "py-3" : "py-2",
  disabled && "opacity-50",
);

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
    className={classNames(getMenuItemClasses({isAF, dense, disabled}), className)}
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
    className={classNames(getMenuItemClasses({isAF, disabled}), className)}
    disabled={disabled}
    disableTouchRipple={disableTouchRipple}
    onClick={onClick}
    component={Link}
    to={to}
  >
    {children}
  </ButtonBaseUntyped>;
}


