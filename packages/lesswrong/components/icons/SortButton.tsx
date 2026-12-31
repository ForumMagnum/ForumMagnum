import React from 'react';
import classNames from 'classnames';
import SwapVert from '@/lib/vendor/@material-ui/icons/src/SwapVert';

const ICON_CLASSES = "cursor-pointer text-[18px] text-grey-600";

const SortButton = ({className, onClick, showIcon=true, label=""}: {
  className?: string,
  onClick?: any,
  label?: React.JSX.Element|string,
  showIcon?: boolean
}) => {
  if (label) {
    return <span className="flex cursor-pointer items-center" onClick={onClick}>
      {showIcon && <SwapVert className={classNames(ICON_CLASSES, "mr-1", className)}/>}
      <span className="type-body2 text-[14px] text-grey-600">{ label }</span>
    </span>
  }
  return <SwapVert className={classNames(ICON_CLASSES, className)} onClick={onClick}/>
}

export default SortButton;


