import classNames from 'classnames';
import React from 'react';

const SideItemLine = ({colorClass}: {
  colorClass: string,
}) => {
  return <span className="hidden w-[13px] max-sm:block">
    <div className={classNames("relative left-[9px] h-6 w-1 rounded-l-[4px]", colorClass)} />
  </span>
}

export default SideItemLine;


