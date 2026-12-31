import React from 'react';
import classNames from 'classnames';

// Derived from material-UI Snackbar

export const Snackbar = (props: {
  className?: string,
  open: boolean,
  children: React.ReactNode,
}) => {
  const {
    children,
    className,
    open,
  } = props;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-snackbar flex items-center justify-center"
    >
      <div className={classNames(
        "transition-transform duration-400 ease-in-out",
        open ? "translate-y-0" : "translate-y-[50px]",
        className,
      )}>
        {children}
      </div>
    </div>
  );
}
