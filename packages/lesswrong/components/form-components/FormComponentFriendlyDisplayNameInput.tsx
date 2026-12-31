import React, { ReactNode } from "react";
import classNames from 'classnames';
import { tenPercentPledgeDiamond, trialPledgeDiamond } from "../ea-forum/users/DisplayNameWithMarkers";
import { TypedFieldApi } from "@/components/tanstack-form-components/BaseAppForm";
import { FormComponentFriendlyTextInput } from "./FormComponentFriendlyTextInput";

export const FormComponentFriendlyDisplayNameInput = ({
  field,
  ...props
}: {
  field: TypedFieldApi<string | null | undefined>;
  multiline?: boolean;
  rows?: number;
  fullWidth?: boolean;
  startAdornment?: ReactNode;
  smallBottomMargin?: boolean;
  className?: string;
  label?: string;
}) => {
  const value = field.state.value;

  const blurbContent = (
    <span>
      If you have taken the {tenPercentPledgeDiamond}10% Pledge or {trialPledgeDiamond}Trial Pledge, consider adding a
      diamond to your name to show others.{" "}
      <a
        className="underline underline-offset-4 hover:underline"
        href="https://www.givingwhatwecan.org/pledge"
        target="_blank"
        rel="noopener noreferrer"
      >
        Learn more.
      </a>
    </span>
  );

  return (
    <div>
      <div className="flex gap-3 max-sm:gap-1.5">
        <FormComponentFriendlyTextInput value={value ?? null} updateCurrentValue={field.handleChange} {...props} className="flex-1" />
      </div>
      <div className={classNames(
        "mt-2 font-[450] text-grey-600 max-[716px]:mr-0",
        // Make it wrap so the text flows better
        "mr-7",
      )}>{blurbContent}</div>
    </div>
  );
};
