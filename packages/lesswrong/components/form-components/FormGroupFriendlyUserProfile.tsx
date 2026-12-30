import React from "react";
import type { FormGroupLayoutProps } from "./FormGroupLayout";

const FormGroupFriendlyUserProfile = ({label, children}: Pick<FormGroupLayoutProps, "label" | "children">) => {
  return (
    <div className="mb-8 flex flex-wrap gap-x-3 gap-y-0 *:basis-full [&_.MuiFormControl-root]:w-full [&_.MuiFormControl-root>*]:w-full sm:[&>.form-component-FormComponentFriendlyTextInput]:basis-[calc(50%_-_6px)]">
      {label && label !== "default" &&
        <div className="font-sans text-[18px] font-semibold text-grey-1000">{label}</div>
      }
      {children}
    </div>
  );
}

export default FormGroupFriendlyUserProfile;


