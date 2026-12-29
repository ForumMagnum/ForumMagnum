import { safeForDarkMode } from '@/components/hooks/defineStyles';
import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import LWTooltip from '@/components/common/LWTooltip';
import KeystrokeDisplay from './KeystrokeDisplay';
import type { ModeratorActionHighlightStyle } from './highlightRules';
import classNames from 'classnames';

export const commandButtonStyles = defineStyles('ModerationCommandButton', (theme: ThemeType) => ({
  button: {
    alignItems: 'center',
    gap: 8,
    padding: '4px 6px 4px 4px',
    borderRadius: 4,
    backgroundColor: theme.palette.background.paper,
    cursor: 'pointer',
    fontSize: 12,
    transition: 'all 0.15s ease',
  },
}), { stylePriority: -1 });

export const activeCommandButtonStyles = (theme: ThemeType) => ({
  backgroundColor: theme.palette.error.light,
  borderColor: theme.palette.error.main,
  color: theme.palette.error.contrastText,
  '&:hover': {
    backgroundColor: theme.palette.error.main,
  },
});

const outlineStyle = (color: string) => ({
  borderColor: color,
  boxShadow: `0 0 0 1px ${color}`,
  '&:hover': {
    borderColor: color,
  },
});

export const moderatorActionHighlightStyles = defineStyles('ModeratorActionHighlight', (theme: ThemeType) => ({
  subtleOutline: {
    boxShadow: `0 0 0 1px ${theme.palette.grey[600]}`,
    '&:hover': {
      boxShadow: `0 0 0 1px ${theme.palette.grey[700]}`,
    },
  },
  green: outlineStyle(theme.palette.primary.main),
  gold: outlineStyle(safeForDarkMode("rgba(204, 153, 0, 1)")),
  black: outlineStyle(theme.palette.grey[900]),
  red: outlineStyle(theme.palette.error.main),
}), { stylePriority: 1 });

const styles = defineStyles('ModerationActionButton', (theme: ThemeType) => ({
  actionButton: {
    display: 'flex',
    justifyContent: 'flex-start',
    border: 0,
    '&:hover': {
      backgroundColor: theme.palette.grey[50],
    },
    '&.active': activeCommandButtonStyles(theme),
  },
}));

const ModerationActionButton = ({label, keystroke, tooltip, onClick, active=false, highlightStyle=null}: {
  label: string;
  keystroke?: string;
  tooltip: string;
  onClick: () => void;
  active?: boolean;
  highlightStyle?: ModeratorActionHighlightStyle | null;
}) => {
  const classes = useStyles(styles);
  const highlightClasses = useStyles(moderatorActionHighlightStyles);
  const commandButtonClasses = useStyles(commandButtonStyles);
  return (
    <LWTooltip title={tooltip} placement="left">
      <div
        className={classNames(
          commandButtonClasses.button,
          classes.actionButton,
          active && 'active',
          highlightStyle && highlightClasses[highlightStyle],
        )}
        onClick={onClick}
      >
        {keystroke && <KeystrokeDisplay keystroke={keystroke} activeContext={active} />}
        <span>{label}</span>
      </div>
    </LWTooltip>
  );
};

export default ModerationActionButton;
