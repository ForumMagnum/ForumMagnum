import React from 'react';
import classNames from 'classnames';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';

export type SubscribedHideReadCheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  visible?: boolean;
  disabled?: boolean;
  label?: string;
  className?: string;
};

const SubscribedHideReadCheckbox = ({
  checked,
  onChange,
  visible = true,
  disabled = false,
  label = 'Hide Read',
  className,
}: SubscribedHideReadCheckboxProps) => {
  return (
    <div className={classNames(
      "flex items-center text-grey-600 transition-[opacity,visibility] duration-300",
      !visible && "pointer-events-none invisible opacity-0",
      className,
    )}>
      <Checkbox
        className="p-1 text-grey-500"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled || !visible}
      />
      <span className="cursor-pointer text-[1.15rem] text-nowrap">
        {label}
      </span>
    </div>
  );
};

export default SubscribedHideReadCheckbox;

