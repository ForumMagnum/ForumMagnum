import React, { useCallback, useMemo } from 'react';
import FormControl from '@/lib/vendor/@material-ui/core/src/FormControl';
import Select from '@/lib/vendor/@material-ui/core/src/Select';
import FormLabel from '@/lib/vendor/@material-ui/core/src/FormLabel';
import OutlinedInput from '@/lib/vendor/@material-ui/core/src/OutlinedInput';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import classNames from 'classnames';
import type { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';
import SectionTitle from "../common/SectionTitle";
import PeopleDirectoryFilterDropdown from "../peopleDirectory/PeopleDirectoryFilterDropdown";
import PeopleDirectorySelectOption from "../peopleDirectory/PeopleDirectorySelectOption";
import { MenuItem } from "../common/Menus";
import { Typography } from "../common/Typography";

type MultiselectOption = {
  value: string,
  label: string
}

/**
 * MultiSelect: A pick-multiple checkbox list. This is split from FormComponentMultiSelect
 * so that it can be used outside of vulcan-forms.
 */
export const MultiSelect = ({value, setValue, label, placeholder, separator, options, variant = "default"}: {
  value: string[],
  setValue: (newValue: any) => void,
  label?: string,
  placeholder?: string,
  separator?: string,
  options: Array<MultiselectOption>,
  variant?: "default" | "grey",
}) => {
  const isGrey = variant === "grey";

  const renderValue = useCallback((selected: string[]) => {
    if (selected.length === 0) {
      return (
        <em className={classNames("text-grey-600", isGrey && "not-italic")}>
          {placeholder}
        </em>
      );
    }

    // If any options are selected, display them separated by commas
    return selected
      .map((s) => options.find(option => option.value === s)?.label)
      .join(separator || ", ");
  }, [isGrey, options, separator, placeholder]);

  const toggleValue = useCallback((newValue: string) => {
    const valueSet = new Set(value);
    if (valueSet.has(newValue)) {
      valueSet.delete(newValue);
    } else {
      valueSet.add(newValue);
    }
    setValue(Array.from(valueSet));
  }, [value, setValue]);

  if (isGrey) {
    return (
      <div>
        {label && <SectionTitle title={label} titleClassName="text-[12px]" />}
        <PeopleDirectoryFilterDropdown
          title={<span>{renderValue(value)}</span>}
          rootClassName="flex min-h-[45px] w-full border-none bg-panel-login-input **:first:grow hover:bg-panel-login-input-hovered"
          titleClassName="h-auto min-h-6"
          className="flex max-h-[400px] flex-col gap-2 overflow-auto p-2"
        >
          {options.map((option) => (
            <PeopleDirectorySelectOption
              key={option.value}
              state={{
                ...option,
                selected: value.some((v) => v === option.value),
                onToggle: toggleValue.bind(null, option.value),
              }}
            />
          ))}
        </PeopleDirectoryFilterDropdown>
      </div>
    );
  }
  return <FormControl>
    {label && <FormLabel className="mb-2 text-[10px]">{label}</FormLabel>}
    <Select
      className="[&_.MuiOutlinedInput-input]:pr-[30px] [&_.MuiOutlinedInput-input]:leading-[1.8rem] [&_.MuiOutlinedInput-input]:whitespace-pre-wrap"
      value={value}
      input={<OutlinedInput labelWidth={0} />}
      onChange={e => {
        // MUI documentation says e.target.value is always an array: https://mui.com/components/selects/#multiple-select
        setValue(e.target.value)
      }}
      multiple
      displayEmpty
      renderValue={renderValue}
      {...!options.length ? {disabled: true} : {}}
    >
        {options.map(option => {
          return <MenuItem key={option.value} value={option.value}>
            <Checkbox checked={value.some(v => v === option.value)} />
            <Typography variant="subheading" component="span">
              {option.label}
            </Typography>
          </MenuItem>
        })}
    </Select>
  </FormControl>
}

interface FormComponentMultiSelectProps {
  field: TypedFieldApi<string[]> | TypedFieldApi<string[] | null | undefined>;
  label?: string;
  placeholder?: string;
  separator?: string;
  options: Array<MultiselectOption>;
  variant?: 'default' | 'grey';
}

export const FormComponentMultiSelect = ({
  field,
  label,
  placeholder,
  separator,
  options,
  variant = 'default',
}: FormComponentMultiSelectProps) => {
  const value = useMemo(() => field.state.value ?? [], [field.state.value]);

  return <MultiSelect
    label={label}
    placeholder={placeholder}
    separator={separator}
    options={options}
    variant={variant}
    value={value}
    setValue={(value) => field.handleChange(value)}
  />
}
