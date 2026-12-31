import React from "react";
import type { TypedFieldApi } from "@/components/tanstack-form-components/BaseAppForm";

export const ColorPicker = ({ value, onChange, disabled, label }: {
  value: string | null;
  onChange: (value: string) => void;
  disabled?: boolean;
  label?: string;
}) => {
  return (
    <div className="font-sans">
      {label && <div className="mb-1 text-[10px] text-grey-alpha/54">{label}</div>}
      <input
        type="color"
        value={value || "#ffffff"}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
    </div>
  );
};

interface FormComponentColorPickerProps {
  field: TypedFieldApi<string | null | undefined>;
  label: string;
  disabled?: boolean;
}

export const FormComponentColorPicker = ({
  field,
  label,
  disabled,
}: FormComponentColorPickerProps) => {
  return <ColorPicker
    value={field.state.value ?? null}
    onChange={(value) => field.handleChange(value)}
    disabled={disabled}
    label={label}
  />
}
