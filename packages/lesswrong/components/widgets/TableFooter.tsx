import React from 'react';
import classNames from 'classnames';
import { TableLvl2Context } from './TableBody';

export const TableFooter = ({className, children}: {
  className?: string
  children?: React.ReactNode
}) => {
  return <TableLvl2Context.Provider value={"footer"}>
    <tfoot className={classNames("table-footer-group", className)}>
      {children}
    </tfoot>
  </TableLvl2Context.Provider>
}
