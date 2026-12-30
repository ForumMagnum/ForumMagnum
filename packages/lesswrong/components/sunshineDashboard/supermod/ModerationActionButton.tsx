import { safeForDarkMode } from '@/components/hooks/defineStyles';
import React from 'react';
import LWTooltip from '@/components/common/LWTooltip';
import KeystrokeDisplay from './KeystrokeDisplay';
import type { ModeratorActionHighlightStyle } from './highlightRules';
import classNames from 'classnames';

export const MODERATOR_ACTION_HIGHLIGHT_CLASSES: Record<ModeratorActionHighlightStyle, string> = {
  subtleOutline: "shadow-[0_0_0_1px_var(--lw-color-grey-600)] hover:shadow-[0_0_0_1px_var(--lw-color-grey-700)]",
  green: "border-primary-main shadow-[0_0_0_1px_var(--lw-color-primary-main)] hover:border-primary-main!",
  gold: safeForDarkMode("border-[#c90] shadow-[0_0_0_1px_rgba(204,153,0,1)] hover:border-[#c90]!"),
  black: "border-grey-900 shadow-[0_0_0_1px_var(--lw-color-grey-900)] hover:border-grey-900!",
  red: "border-error-main shadow-[0_0_0_1px_var(--lw-color-error-main)]",
};

const ModerationActionButton = ({label, keystroke, tooltip, onClick, active=false, highlightStyle=null}: {
  label: string;
  keystroke?: string;
  tooltip: string;
  onClick: () => void;
  active?: boolean;
  highlightStyle?: ModeratorActionHighlightStyle | null;
}) => {
  return (
    <LWTooltip title={tooltip} placement="left">
      <div
        className={classNames(
          "flex cursor-pointer items-center justify-start gap-2 rounded-[4px] border-none bg-paper py-1 pr-1.5 pl-1 text-[12px] transition-all duration-150 hover:bg-grey-50 [&.active]:border-error-main [&.active]:bg-error-light [&.active]:text-error-contrast-text [&.active]:hover:bg-error-main",
          active && "active",
          highlightStyle && MODERATOR_ACTION_HIGHLIGHT_CLASSES[highlightStyle],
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
