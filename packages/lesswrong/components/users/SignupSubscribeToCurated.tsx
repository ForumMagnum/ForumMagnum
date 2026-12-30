import React, { useState } from 'react';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import Info from '@/lib/vendor/@material-ui/icons/src/Info';
import InputLabel from '@/lib/vendor/@material-ui/core/src/InputLabel';
import { TooltipSpan } from '../common/FMTooltip';

const SignupSubscribeToCurated = ({defaultValue, onChange}: {
  defaultValue: boolean,
  onChange: (checked: boolean) => void,
}) => {
  const [checked, setChecked] = useState(defaultValue);

  const emailType = 'Curated posts';

  return <div>
    <InputLabel className="mt-1 mb-2.5 flex cursor-pointer items-center type-body2! whitespace-nowrap">
      <Checkbox
        checked={checked}
        className="py-0 pr-1.5 pl-0"
        onChange={(_ev, newChecked) => {
          setChecked(newChecked)
          onChange(newChecked)
        }}
      />
      Subscribe to {emailType}
        <TooltipSpan title="Emails 2-3 times per week with the best posts, chosen by the LessWrong moderation team.">
          <Info className="ml-1.5 size-4 align-middle text-grey-alpha/40"/>
        </TooltipSpan>
    </InputLabel>
  </div>
}

export default SignupSubscribeToCurated


