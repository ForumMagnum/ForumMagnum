import React from 'react';

/** A button for something a setting offers other than saving it, which is SettingsSaveButton's job */
const SettingsButton = ({ onClick, disabled, ariaLabel, children }: {
  onClick: () => void;
  disabled?: boolean;
  ariaLabel?: string;
  children: React.ReactNode;
}) => {
  return (
    <button type="button" className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border border-grey-alpha/20 bg-transparent px-4 py-2 font-sans text-[13px] font-medium whitespace-nowrap text-grey-700 transition-[border-color,color] duration-150 hover:not-disabled:border-grey-alpha/40 hover:not-disabled:bg-grey-alpha/3 hover:not-disabled:text-grey-900 disabled:cursor-not-allowed disabled:opacity-50" onClick={onClick} disabled={disabled} aria-label={ariaLabel}>
      {children}
    </button>
  );
};

export default SettingsButton;
