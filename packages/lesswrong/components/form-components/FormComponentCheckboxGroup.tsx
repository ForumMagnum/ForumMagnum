import React, { useCallback, useMemo } from 'react';
import classNames from 'classnames';
import without from 'lodash/without';
import type { FieldValueBinding } from '@/components/tanstack-form-components/BaseAppForm';

export const FormComponentCheckboxGroup = ({ field, label, options }: {
  field: FieldValueBinding<string[] | null | undefined, string[]>
  label: string
  options: Array<{value: string, label: string}>
}) => {
  const value = useMemo(() => field.state.value ?? [], [field.state.value]);

  const toggleOption = useCallback((optionValue: string) => {
    const newValue = value.includes(optionValue)
      ? without(value, optionValue)
      : [...value, optionValue];
    field.handleChange(newValue);
  }, [value, field]);

  return (
    <div className="px-0 py-2">
      <div className="mb-2 text-[14px] leading-[1.4] font-medium text-grey-800">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map(option => {
          const checked = value.includes(option.value);
          return (
            <div
              key={option.value}
              className={classNames(
                "flex cursor-pointer items-center gap-1.5 rounded-[6px] border px-2.5 py-[5px] transition-[border-color,background-color] duration-150 select-none",
                checked ? "border-primary-main bg-primary-main/4 hover:bg-primary-main/7" : "border-grey-alpha/12 hover:border-grey-alpha/25 hover:bg-grey-alpha/3",
              )}
              onClick={() => toggleOption(option.value)}
            >
              <div className={classNames(
                "relative size-4 shrink-0 rounded-sm border-[1.5px] transition-[border-color,background-color] duration-150",
                checked ? "border-primary-main bg-primary-main after:absolute after:top-px after:left-1 after:h-[9px] after:w-[5px] after:rotate-45 after:border-t-0 after:border-r-2 after:border-b-2 after:border-l-0 after:border-always-white" : "border-grey-alpha/25",
              )} />
              <span className="text-[13px] text-grey-700">{option.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
