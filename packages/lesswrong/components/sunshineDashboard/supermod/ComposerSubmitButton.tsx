import React from 'react';
import classNames from 'classnames';
import KeystrokeDisplay from './KeystrokeDisplay';

/**
 * Submit button for the supermod sidebar composers (Send DM / Reject): shows
 * a keystroke badge matching the actual keyboard shortcut, and is greyed out
 * while there's nothing to submit. Pass `danger` for destructive submits.
 */
const ComposerSubmitButton = ({ label, disabled, onClick, type = 'button', keystroke = 'Ctrl+Enter', danger = false }: {
  label: React.ReactNode,
  disabled: boolean,
  onClick?: () => void,
  type?: 'button' | 'submit',
  keystroke?: string,
  danger?: boolean,
}) => {
  return <button
    type={type}
    onClick={onClick}
    disabled={disabled}
    className={classNames(
      "inline-flex items-center gap-2 rounded-[4px] border border-grey-300 bg-paper py-1 pr-1.5 pl-1 [font-family:inherit] text-[12px] transition-all duration-150 not-disabled:hover:border-grey-400 not-disabled:hover:bg-grey-50",
      disabled ? "cursor-default opacity-50" : "cursor-pointer",
      danger ? "text-error-main" : "text-inherit",
    )}
  >
    <KeystrokeDisplay keystroke={keystroke} />
    {label}
  </button>;
};

export default ComposerSubmitButton;
