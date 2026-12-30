import React from 'react';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import InputLabel from '@/lib/vendor/@material-ui/core/src/InputLabel';
import { TooltipSpan } from '../common/FMTooltip';
import { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';

const DefaultTooltip = () => {
  return <div className="[&_p]:my-1! [&_ul]:mt-1 [&_ul]:py-0 [&_ul]:pl-6">
    <p>LW moderators will consider this post for frontpage</p>
    <p className="italic">Things to aim for:</p>
    <ul>
      <li className="italic">
        Usefulness, novelty and fun
      </li>
      <li className="italic">
        Timeless content (minimize reference to current events)
      </li>
      <li className="italic">
        Explain rather than persuade
      </li>
    </ul>
  </div>
}

export const SubmitToFrontpageCheckbox = ({ field, label, tooltip }: {
  field: TypedFieldApi<boolean | null | undefined>;
  label?: string;
  tooltip?: string;
}) => {
  const handleClick = () => {
    field.handleChange(!field.state.value);
  };

  const displayedTooltip = tooltip
    ? <>{tooltip}</>
    : <DefaultTooltip/>
  const displayedLabel = label ?? 'Moderators may promote to Frontpage';

  return <div className="max-md:order-1 max-md:w-full">
    <TooltipSpan title={displayedTooltip}>
      <div className="flex items-center max-md:w-full max-md:max-w-none max-md:justify-end max-md:pr-6">
        <InputLabel className="SubmitToFrontpageCheckbox-checkboxLabel mt-[3px] cursor-pointer align-middle font-sans text-[14px] leading-[1.25em] text-grey-680">
          <Checkbox checked={!!field.state.value} onClick={handleClick} className="p-1.5" />
          {displayedLabel}
        </InputLabel>
      </div>
    </TooltipSpan>
  </div>
};
