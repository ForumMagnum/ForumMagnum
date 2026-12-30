import React, { useContext } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { TableLvl2Context } from './TableBody';

/**
 * Will automatically set dynamic row height
 * based on the material table element parent (head, body, etc).
 */
export function TableRow(props: {
  hover?: boolean
  selected?: boolean
  className?: string
  children?: React.ReactNode,
}) {
  const {
    className: classNameProp,
    hover=false,
    selected=false,
    children,
  } = props;
  const tablelvl2 = useContext(TableLvl2Context);

  const className = classNames(
    "table-row align-middle text-inherit outline-none",
    selected && "bg-grey-alpha/4 dark:bg-grey-alpha/8",
    hover && "hover:bg-grey-alpha/7 dark:hover:bg-grey-alpha/14",
    (tablelvl2 === 'head' || tablelvl2 === 'footer') ? "h-14" : "h-12",
    classNameProp,
  );

  return <tr className={className}>
    {children}
  </tr>
}

TableRow.contextTypes = {
  tablelvl2: PropTypes.object,
};
