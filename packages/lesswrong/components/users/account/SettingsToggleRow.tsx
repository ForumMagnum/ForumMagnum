import React, { useCallback } from 'react';
import classNames from 'classnames';

interface SettingsToggleRowProps {
  value: boolean | null | undefined;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

const SettingsToggleRow = ({
  value,
  onChange,
  label,
  description,
  disabled = false,
}: SettingsToggleRowProps) => {
  const isOn = !!value;

  const onToggle = useCallback(() => {
    onChange(!isOn);
  }, [onChange, isOn]);

  return (
    <div className={classNames(
      "flex items-center justify-between gap-6 border-b border-grey-alpha/6 px-0 py-3 last:border-b-0",
      disabled && "pointer-events-none opacity-45",
    )}>
      <div className="min-w-0 flex-1 cursor-pointer" onClick={onToggle}>
        <div className="text-[14px] leading-[1.4] font-medium text-grey-800">{label}</div>
        {description && <div className="mt-0.5 text-[12.5px] leading-[1.45] text-grey-500">{description}</div>}
      </div>
      <div
        className={classNames(
          // Custom toggle built to avoid the registerComponent pattern
          "relative h-5 w-9 min-w-9 shrink-0 cursor-pointer rounded-[10px] transition-[background-color] duration-200",
          isOn ? "bg-primary-main" : "bg-grey-300",
        )}
        onClick={onToggle}
      >
        <div className={classNames(
          "absolute top-0.5 size-4 rounded-full bg-always-white shadow-more-focused transition-[left] duration-200",
          isOn ? "left-[18px]" : "left-0.5",
        )} />
      </div>
    </div>
  );
};

export default SettingsToggleRow;
