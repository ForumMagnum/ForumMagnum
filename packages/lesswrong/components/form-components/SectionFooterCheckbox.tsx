import React from 'react';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import classNames from 'classnames';
import type { Placement as PopperPlacementType } from "popper.js"
import LWTooltip from "../common/LWTooltip";

const SectionFooterCheckbox = ({label, onClick, value, disabled, tooltip, tooltipPlacement="bottom-start", labelClassName}: {
  label: string|React.ReactNode,
  onClick: (ev: React.MouseEvent) => void,
  value: boolean,
  disabled?: boolean,
  tooltip?: any,
  tooltipPlacement?: PopperPlacementType,
  labelClassName?: string
}) => {
  const checkbox = <span className={classNames(
    "SectionFooterCheckbox-root flex items-center type-body2 max-sm:order-0 max-sm:flex-[1_0_100%]",
    disabled ? "cursor-default opacity-50" : "cursor-pointer",
  )} onClick={!disabled ? onClick : undefined}>
    <Checkbox disableRipple classes={{root: "pt-px pr-2 pb-0 pl-0 text-lw-tertiary-main [&_svg]:relative [&_svg]:size-[1.3rem]", checked: "text-lw-tertiary-main!"}} checked={value} />
    <span className={classNames("text-lw-tertiary-main", labelClassName)}>{ label }</span>
  </span>

  if (tooltip) {
    return <LWTooltip title={tooltip} placement={tooltipPlacement}>
      {checkbox}
    </LWTooltip>
  } else {
    return checkbox
  }
}

export default SectionFooterCheckbox;


