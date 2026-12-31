import React, { ReactNode } from "react";
import { GREY_INPUT_CLASSES, GREY_INPUT_HIGHLIGHT_ON_HOVER_CLASSES } from "./greyInputStyles";
import TextField from "@/lib/vendor/@material-ui/core/src/TextField";
import classNames from "classnames";
import SectionTitle from "../common/SectionTitle";

export const FormComponentFriendlyTextInput = ({
  updateCurrentValue,
  value,
  label,
  disabled,
  multiline,
  rows,
  startAdornment,
  smallBottomMargin,
  className,
}: {
  value: string | null | undefined,
  updateCurrentValue: (value: string | null | undefined) => void,
  label?: string,
  disabled?: boolean,
  multiline?: boolean,
  rows?: number,
  fullWidth?: boolean,
  startAdornment?: ReactNode,
  smallBottomMargin?: boolean,
  className?: string,
}) => {
  return (
    <div className={classNames(className, smallBottomMargin && "-mb-6!")}>
      {label &&
        <SectionTitle title={label} noTopMargin titleClassName="text-[12px]" />
      }
      <TextField
        value={value ?? ""}
        onChange={(event) => updateCurrentValue(event.target.value)}
        multiline={multiline}
        rows={rows}
        className={classNames(
          GREY_INPUT_CLASSES,
          GREY_INPUT_HIGHLIGHT_ON_HOVER_CLASSES,
          "[&_.MuiInputBase-input]:p-0 [&_.MuiInputBase-input]:text-[14px] [&_.MuiInputBase-input]:text-grey-1000",
        )}
        disabled={disabled}
        InputProps={{
          disableUnderline: true,
          startAdornment,
        }}
      />
    </div>
  );
}
