import React from 'react';

interface SelectOption {
  label: string;
  value: string | number;
}

interface SettingsSelectProps {
  value: string | number | null | undefined;
  onChange: (value: string) => void;
  options: SelectOption[] | readonly SelectOption[];
}

interface SettingsSelectRowProps extends SettingsSelectProps {
  label: string;
  description?: string;
  /** More controls for the same setting, shown under the select */
  controlsBelowSelect?: React.ReactNode;
}

/** The select of a SettingsSelectRow on its own, for a select that goes with other controls */
export const SettingsSelect = ({ value, onChange, options, ariaLabel }: SettingsSelectProps & {
  ariaLabel?: string;
}) => {
  return (
    <select
      className="max-w-full cursor-pointer appearance-none rounded-[6px] border border-grey-alpha/15 bg-panel-default bg-[url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%2710%27%20height=%276%27%3E%3Cpath%20d=%27M0%200l5%206%205-6z%27%20fill=%27%23666%27/%3E%3C/svg%3E)] bg-position-[right_10px_center] bg-no-repeat py-1.5 pr-8 pl-3 font-sans text-[13px] text-grey-800 transition-[border-color] duration-150 hover:border-grey-alpha/30 focus:border-primary-main focus:outline-none max-sm:w-full"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
};

const SettingsSelectRow = ({
  value,
  onChange,
  label,
  description,
  options,
  controlsBelowSelect,
}: SettingsSelectRowProps) => {
  return (
    <div className="flex items-center justify-between gap-6 border-b border-grey-alpha/6 px-0 py-3 last:border-b-0 max-sm:flex-col max-sm:items-start max-sm:gap-2">
      <div className="min-w-0 flex-1">
        <div className="text-[14px] leading-[1.4] font-medium text-grey-800">{label}</div>
        {description && <div className="mt-0.5 text-[12.5px] leading-[1.45] text-grey-500">{description}</div>}
      </div>
      <div className="shrink-0 max-sm:w-full">
        <SettingsSelect value={value} onChange={onChange} options={options} />
        {controlsBelowSelect}
      </div>
    </div>
  );
};

export default SettingsSelectRow;
