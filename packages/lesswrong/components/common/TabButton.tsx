import React, { useState } from 'react';
import classNames from 'classnames';
import LWTooltip from './LWTooltip';
import ForumIcon from './ForumIcon';
import { defineStyles, useStyles } from '../hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles('TabButton', (theme: ThemeType) => ({
  tab: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: '120px',
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    lineHeight: '23px',
    fontWeight: '500',
    padding: '4px 8px',
    borderRadius: 3,
    cursor: 'pointer',
    border: 'none',
    background: 'none',
    position: 'relative',
    transition: 'all 0.2s',
    [breakpoints.down('xs')]: {
      fontSize: 13,
      padding: '3px 6px',
      minWidth: '100px',
    }
  },
  inactiveTab: {
    ...(theme.dark ? {
      backgroundColor: theme.palette.tab.inactive.bannerAdBackground,
      backdropFilter: theme.palette.filters.bannerAdBlurMedium,
      color: theme.palette.text.bannerAdOverlay,
    } : {
      backgroundColor: theme.palette.panelBackground.default,
      color: theme.palette.tab.inactive.text,
    }),
    '&:hover': {
      color: theme.palette.tab.inactive.hover.text
    },
  },
  activeTab: {
    backgroundColor: theme.palette.tab.active.background,
    color: theme.palette.text.alwaysWhite,
    backdropFilter: theme.palette.filters.bannerAdBlurMedium,
    '&:hover': {
      backgroundColor: theme.palette.tab.active.hover.background
    },
  },
  labsIcon: {
    marginLeft: 3,
    alignSelf: 'center',
    height: 14,
    width: 14,
    [breakpoints.down('xs')]: {
      height: 13,
      width: 13,
    }
  },
  sparkleIcon: {
    marginLeft: 3,
    alignSelf: 'center',
    height: 18,
    width: 18,
    [breakpoints.down('xs')]: {
      height: 13,
      width: 13,
    }
  },
  personIcon: {
    position: 'relative',
    top: 1,
    marginLeft: 2,
    alignSelf: 'center',
    height: 16,
    width: 16,
  },
  dropdownIcon: {
    marginLeft: 6,
    alignSelf: 'center',
    height: 12,
    width: 12,
  },
}));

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
  dropdownOpen?: boolean;
}

/**
 * A reusable tab button component with pill-style background
 * Used in HomePostsViewPicker and other tab interfaces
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
  dropdownOpen,
}: TabButtonProps) => {
  const classes = useStyles(styles);
  const [tooltipDismissed, setTooltipDismissed] = useState(false);
  const isDropdown = dropdownOpen !== undefined;

  const handleClick = () => {
    setTooltipDismissed(true);
    onClick();
  };

  const buttonContent = (
    <button
      onClick={handleClick}
      onMouseLeave={() => setTooltipDismissed(false)}
      aria-haspopup={isDropdown ? "menu" : undefined}
      aria-expanded={dropdownOpen}
      className={classNames(
        classes.tab,
        isActive ? classes.activeTab : classes.inactiveTab,
        className
      )}
    >
      {label}
      {showLabsIcon && <ForumIcon icon="LabBeaker" className={classes.labsIcon} />}
      {showSparkleIcon && <ForumIcon icon="Sparkle" className={classes.sparkleIcon} />}
      {showPersonIcon && <ForumIcon icon="User" className={classes.personIcon} />}
      {isDropdown && <ForumIcon icon="ThickChevronDown" className={classes.dropdownIcon} />}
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
