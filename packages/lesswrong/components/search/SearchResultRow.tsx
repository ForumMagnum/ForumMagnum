import React from 'react';
import classNames from 'classnames';
import SearchResultLink from './SearchResultLink';

export default function SearchResultRow({href, label, icon, compact, className, onPointerEnter, children}: {
  href: string;
  label: string;
  icon?: React.ReactNode;
  compact?: boolean;
  className?: string;
  onPointerEnter?: () => void;
  children: React.ReactNode;
}) {
  return <div className={classNames(
    "relative",
    !!icon && "max-md:pr-2 max-md:pl-9",
    !!icon && !compact && "py-2.5 pr-4 pl-[42px] max-md:py-2",
    !!compact && "py-1 pr-2 pl-9",
  )} onPointerEnter={onPointerEnter}>
    <SearchResultLink href={href} label={label} />
    {icon}
    <div className={classNames("min-w-0", className)}>{children}</div>
  </div>;
}
