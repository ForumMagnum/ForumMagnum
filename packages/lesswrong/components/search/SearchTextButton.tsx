import React from 'react';
import classNames from 'classnames';

export default function SearchTextButton({emphasized = false, onClick, children}: {
  emphasized?: boolean,
  onClick: () => void,
  children: React.ReactNode,
}) {
  return <button type="button" className={classNames(
    "min-h-10 cursor-pointer border-none bg-transparent py-0 type-body2 text-primary-main focus-visible:outline focus-visible:outline-grey-500",
    emphasized ? "px-3 font-semibold" : "px-2",
  )} onClick={onClick}>{children}</button>;
}
