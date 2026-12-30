import React from 'react'
import Button from '@/lib/vendor/@material-ui/core/src/Button'
import { TooltipSpan } from "@/components/common/FMTooltip";
import type { AnyFormApi } from '@tanstack/react-form'

interface GroupFormSubmitProps {
  submitLabel?: string;
  document: { inactive?: boolean };
  formType: string;
  formApi: AnyFormApi;
  disabled?: boolean;
}

export const GroupFormSubmit = ({
  submitLabel = "Submit",
  document,
  formType,
  formApi,
  disabled,
}: GroupFormSubmitProps) => {
  const handleToggleInactive = () => {
    formApi.setFieldValue('inactive', !document.inactive)
  };

  return (
    <div className="mt-5 flex">
      {formType === 'edit' &&
        <TooltipSpan title={document.inactive
          ? "Display the group on maps and lists again"
          : "This will hide the group from all maps and lists"}
        >
          <Button
            type="submit"
            onClick={handleToggleInactive}
            className="ml-[5px] pb-0.5 text-[16px] text-error-main! hover:bg-panel-darken05"
            disabled={disabled}
          >
           {document.inactive ? "Reactivate group" : "Mark group as inactive"} 
          </Button>
        </TooltipSpan>
      }
      <Button
        type="submit"
        className="ml-auto pb-0.5 text-[16px] text-lw-tertiary-main hover:bg-panel-darken05"
        disabled={disabled}
      >
        {submitLabel}
      </Button>
    </div>
  );
}
