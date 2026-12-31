import React, { createContext } from 'react';
import classNames from 'classnames';

export const TableLvl2Context = createContext<string|null>(null);

export function TableBody({className, children}: {
  className?: string
  children?: React.ReactNode
}) {
  return <TableLvl2Context.Provider value={"body"}>
    <tbody className={classNames("table-row-group", className)}>
      {children}
    </tbody>
  </TableLvl2Context.Provider>
}
