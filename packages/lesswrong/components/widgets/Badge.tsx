import React from 'react';
import classNames from 'classnames';

export const Badge = ({badgeContent, className, badgeClassName, children}: {
  badgeContent: React.ReactNode
  className?: string,
  badgeClassName?: string,
  children: React.ReactNode
}) => {
  return (
    <span className={classNames("relative inline-flex align-middle", className)}>
      {children}
      <span className={classNames(
        "absolute -top-[11px] -right-[11px] flex size-[22px] flex-row flex-wrap content-center items-center justify-center rounded-full font-sans text-[12px] text-normal",
        // Render the badge on top of potential ripples.
        "z-1",
        badgeClassName,
      )}>{badgeContent}</span>
    </span>
  );
}
