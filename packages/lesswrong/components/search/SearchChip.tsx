import React from 'react';
import classNames from 'classnames';

const SearchChip = ({selected, onToggle, Icon, children, className}: {
  selected: boolean,
  onToggle: () => void,
  Icon?: React.ComponentType<{className?: string}>,
  children: React.ReactNode,
  className?: string,
}) => {
  return <button
    type="button"
    role="checkbox"
    aria-checked={selected}
    className={classNames(
      "box-border inline-flex min-h-[26px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-sm border-none px-2 py-[3px] type-body2 text-[13px] leading-5 font-medium whitespace-nowrap transition-[background-color,color] duration-200 focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-grey-500 motion-reduce:transition-none pointer-coarse:min-h-10",
      selected ? "bg-tab-active text-always-white hover:bg-tab-active-hover" : "bg-panel-default text-tab-inactive hover:text-tab-inactive-hover",
      className,
    )}
    onClick={onToggle}
  >
    {Icon && <Icon className="size-4 shrink-0" />}
    {children}
  </button>;
};

export default SearchChip;
