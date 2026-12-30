import React from 'react';
import classNames from 'classnames';
import ForumIcon from '../common/ForumIcon';
import LWTooltip from '../common/LWTooltip';

export type HideReadToggleIconProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  visible?: boolean;
  disabled?: boolean;
  className?: string;
};

const HideReadToggleIcon = ({
  checked,
  onChange,
  visible = true,
  disabled = false,
  className,
}: HideReadToggleIconProps) => {
  const tooltipTitle = checked ? "Currently hiding items that are fully read" : "Showing all items, including fully read";
  const iconName = checked ? "EyeSlash" : "Eye";
  
  return (
    <div className={classNames(
      "flex items-center justify-center",
      !visible && "pointer-events-none invisible opacity-0",
      className,
    )}>
      <LWTooltip title={tooltipTitle} placement="bottom">
        <button
          className="flex h-8 w-6 cursor-pointer items-center justify-center rounded-[50%] border-none bg-transparent p-0 text-grey-600 transition-all duration-200 hover:opacity-80"
          onClick={() => onChange(!checked)}
          disabled={disabled || !visible}
          aria-label={tooltipTitle}
        >
          <ForumIcon icon={iconName} className="[--icon-size:20px]" />
        </button>
      </LWTooltip>
    </div>
  );
};

export default HideReadToggleIcon;
