import React, { useContext } from 'react';
import classNames from 'classnames';
import { TableLvl2Context } from './TableBody';

export function TableCell(props: {
  children?: React.ReactNode,
  className?: string
}) {
  const {
    children,
    className: classNameProp,
    ...other
  } = props;

  const tablelvl2 = useContext(TableLvl2Context);
  const Component = tablelvl2 && tablelvl2 === 'head' ? 'th' : 'td';

  let scope = undefined;
  if (tablelvl2 && tablelvl2 === 'head') {
    scope = 'col';
  }

  const className = classNames(
    "tw-table-cell border-[light-dark(rgba(224,224,224,1),rgba(50,50,50,1))] text-left [vertical-align:inherit] last:pr-6",
    tablelvl2 && tablelvl2 === 'body' ? "my-0 px-4 py-3 text-[14.3px] leading-[19.5px] font-normal [word-break:normal] text-primary" : "py-1 pr-14 pl-6",
    tablelvl2 !== 'footer' && "border-b",
    tablelvl2 && tablelvl2 === 'head' && "text-[0.75rem] font-medium text-secondary",
    tablelvl2 && tablelvl2 === 'footer' && "text-[0.75rem] text-secondary",
    classNameProp,
  );

  return (
    <Component className={className} scope={scope} {...other}>
      {children}
    </Component>
  );
}
