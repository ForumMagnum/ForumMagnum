import React from 'react';
import classNames from 'classnames';

const SunshineListItem = ({children, hover=false}: {
  children: React.ReactNode,
  hover?: boolean,
}) => {
  return <div className={classNames("relative border-t border-grey-alpha/10 py-2 pr-2 pl-4", hover && "bg-grey-50")}>
    <div className="overflow-hidden type-post leading-[1.2rem]">
      { children }
    </div>
  </div>
};

export default SunshineListItem;


