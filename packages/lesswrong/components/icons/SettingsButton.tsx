import React from 'react';
import classNames from 'classnames';
import ForumIcon from "../common/ForumIcon";

const ICON_CLASSES = "cursor-pointer text-grey-600 [--icon-size:18px]";

const SettingsButton = ({className, onClick, showIcon=true, label="", useArrow, textShadow = false, labelClassName}: {
  className?: string,
  onClick?: any,
  label?: React.ReactNode,
  showIcon?: boolean,
  useArrow?: 'up' | 'down'
  textShadow?: boolean,
  labelClassName?: string,
}) => {
  const iconType = !!useArrow ? "ThickChevronDown" : "Settings"

  if (label) {
    return <span className={classNames("flex cursor-pointer items-center", className)} onClick={onClick}>
      {showIcon && <ForumIcon icon={iconType} className={classNames(
        ICON_CLASSES,
        "mx-1",
        useArrow==='up' && "rotate-180",
      )}/>}
      <span className={classNames(
        "type-body2 text-[14px]",
        textShadow ? "text-primary text-shadow-[0_0_2px_var(--lw-text-color-inverted-background-text)]" : "text-grey-600",
        labelClassName,
      )}>{ label }</span>
    </span>
  }
  return <ForumIcon icon={iconType} className={classNames(ICON_CLASSES, className, useArrow==='up' && "rotate-180")} onClick={onClick}/>
}

export default SettingsButton;
