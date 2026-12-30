import React, { useState } from 'react';
import classNames from 'classnames';
import LWTooltip from './LWTooltip';
import ForumIcon from './ForumIcon';

export interface TabButtonProps {
  label: string;
  isActive: boolean;
  onClick: () => void;
  description?: string | null;
  showLabsIcon?: boolean;
  showSparkleIcon?: boolean;
  showPersonIcon?: boolean;
  className?: string;
  showTooltip?: boolean;
}

/**
 * A reusable tab button component with pill-style background
 * Used in TabPicker and other tab interfaces
 */
const TabButton = ({
  label,
  isActive,
  onClick,
  description,
  showLabsIcon,
  showSparkleIcon,
  showPersonIcon,
  className,
  showTooltip = true,
}: TabButtonProps) => {
  const [tooltipDismissed, setTooltipDismissed] = useState(false);

  const handleClick = () => {
    setTooltipDismissed(true);
    onClick();
  };

  const buttonContent = (
    <button
      onClick={handleClick}
      onMouseLeave={() => setTooltipDismissed(false)}
      className={classNames(
        "relative flex min-w-[120px] cursor-pointer items-center justify-center rounded-sm border-none px-2 py-1 font-sans text-[14px] leading-[23px] font-medium backdrop-filter-none transition-all duration-200 max-sm:min-w-[100px] max-sm:px-1.5 max-sm:py-[3px] max-sm:text-[13px] dark:backdrop-blur-[4px]",
        isActive ? "bg-tab-active text-always-white hover:bg-tab-active-hover" : "bg-panel-default text-tab-inactive hover:text-tab-inactive-hover dark:bg-always-black/30 dark:text-grey-1000",
        className,
      )}
    >
      {label}
      {showLabsIcon && <ForumIcon icon="LabBeaker" className="ml-[3px] self-center [--icon-size:14px] max-sm:[--icon-size:13px]" />}
      {showSparkleIcon && <ForumIcon icon="Sparkle" className="ml-[3px] self-center [--icon-size:18px] max-sm:[--icon-size:13px]" />}
      {showPersonIcon && <ForumIcon icon="User" className="relative top-px ml-0.5 self-center [--icon-size:16px]" />}
    </button>
  );

  if (showTooltip && description) {
    return (
      <LWTooltip
        title={description}
        placement="top-start"
        distance={8}
        disabled={tooltipDismissed}
        hideOnTouchScreens
      >
        {buttonContent}
      </LWTooltip>
    );
  }

  return buttonContent;
};

export default TabButton;
