import React from 'react';
import classNames from 'classnames';

export const Table = ({className, children}: {
  className?: string
  children?: React.ReactNode
}) => {
  return <table className={classNames("tw-table w-full border-collapse [border-spacing:0]", className)}>
    {children}
  </table>
}

