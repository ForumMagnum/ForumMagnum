import classNames from 'classnames';
import { safeForDarkMode } from '@/components/hooks/defineStyles';
import React from 'react';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import type { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';

interface MultiSelectButtonsProps {
  field: TypedFieldApi<string[]> | TypedFieldApi<string[] | null | undefined>;
  label?: string;
  options: Array<{ value: string; label?: string }>;
  className?: string;
  disabled?: boolean;
}

export const MultiSelectButtons = ({
  field,
  label,
  options,
  className,
  disabled = false,
}: MultiSelectButtonsProps) => {
  const currentValue = field.state.value;

  const handleClick = (option: string) => {
    const newValue = currentValue?.includes(option)
      ? currentValue.filter(v => v !== option)
      : [...(currentValue ?? []), option];

    field.handleChange(newValue);
  };

  return <div className={classNames('multi-select-buttons', className)}>
    {label && <label className="mr-2.5">{label}</label>}
    {options.map((option) => {
      const selected = currentValue?.includes(option.value) ?? false;
      return <Button
        className={classNames(
          "min-w-[63px] rounded-none normal-case",
          // TODO: Pick typography for this button. (This is just the typography that
          // Material UI v0 happened to use.)
          "font-sans text-[16px] font-medium",
          // TODO: This green is hardcoded, but it's k because it's only used for events
          selected && safeForDarkMode("bg-[rgba(100,169,105,0.9)] hover:bg-[rgba(100,169,105,0.5)]"),
          selected ? "text-always-white" : "bg-transparent text-dim60 hover:bg-panel-hover-highlight-grey",
        )}
        disabled={disabled}
        onClick={() => handleClick(option.value)}
        onBlur={field.handleBlur}
        key={option.value}
      >
        {option.label || option.value}
      </Button>
    })}
  </div>
}
