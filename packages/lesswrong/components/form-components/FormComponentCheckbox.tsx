import React from 'react';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import classNames from 'classnames';
import FormControlLabel from '@/lib/vendor/@material-ui/core/src/FormControlLabel';
import type { FieldValueBinding } from '@/components/tanstack-form-components/BaseAppForm';
import { Typography } from "../common/Typography";

export interface FormComponentCheckboxProps {
  field: FieldValueBinding<boolean | null | undefined, boolean> & {
    name: string;
    handleBlur: () => void;
  };
  label?: string;
  disabled?: boolean;
  className?: string;
}

const FormComponentCheckbox = ({
  field,
  label,
  disabled = false,
  className,
}: FormComponentCheckboxProps) => {
  // For some reason the `htmlFor` attribute doesn't seem to make the label clickable,
  // so I've gone ahead and wrapped the checkbox in a FormControlLabel.
  const id = `checkbox-${field.name}`;

  const checkbox = <Checkbox
    id={id}
    className="h-0 w-9"
    checked={!!field.state.value}
    onChange={(_, checked) => field.handleChange(checked)}
    onBlur={field.handleBlur}
    disabled={disabled}
    disableRipple
  />;

  const displayedLabel = label && <Typography htmlFor={id} className="inline cursor-pointer" variant="body2" component="label">{label}</Typography>;

  return (
    <FormControlLabel
      className={classNames("mt-[5px] mr-6 ml-0 flex items-center", className)}
      control={checkbox}
      label={displayedLabel}
    />
  );
}

export default FormComponentCheckbox;


