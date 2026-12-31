import React from 'react';
import classNames from 'classnames'

const TabNavigationSubItem = ({children, className}: {
  children?: React.ReactNode,
  className?: string,
}) => {
  return <div className={classNames(
    "box-content block overflow-hidden pb-2 type-body2 text-[1rem] whitespace-nowrap text-grey-700 hover:text-grey-900 dark:text-grey-1000",
    // The padding is as wide as an icon and the space around it. The rest of the
    // width is what's left of the menu's, less some space on the right.
    "w-[172px] pl-[62px]",
    className,
  )}>
    {children}
  </div>
}

export default TabNavigationSubItem;


