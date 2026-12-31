import classNames from 'classnames';
import React from 'react';

const SideItemLine = ({colorClass}: {
  colorClass: string,
}) => {
  return <span className="block w-[13px] sm:hidden">
    <div className={classNames("relative left-[9px] h-6 w-1 rounded-l-[4px]", colorClass)} />
  </span>
}

export default SideItemLine;


