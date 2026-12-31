import React from 'react';
import classNames from 'classnames';
import { TableLvl2Context } from './TableBody';

export function TableHead({className, children}: {
  className?: string
  children?: React.ReactNode
}) {
  return <TableLvl2Context.Provider value={"head"}>
    <thead className={classNames("table-header-group", className)}>
      {children}
    </thead>
  </TableLvl2Context.Provider>
}
