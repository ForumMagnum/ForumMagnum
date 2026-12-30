import React, { useCallback } from "react";
import classNames from "classnames";

export const ToggleSwitch = ({value, setValue, smallVersion, className}: {
  value: boolean,
  setValue?: (value: boolean) => void,
  smallVersion?: boolean,
  className?: string,
}) => {
  const onToggle = useCallback(() => {
    setValue?.(!value);
  }, [value, setValue]);

  return (
    <div onClick={onToggle} className={classNames(
      "ToggleSwitch-root relative cursor-pointer overflow-hidden rounded-[10px] bg-grey-400",
      smallVersion ? "h-4 w-7 min-w-7" : "h-5 w-[34px] min-w-[34px]",
      className,
    )}>
      <div className={classNames(
        "absolute rounded-[10px] p-0.5 transition-all duration-200 ease-in-out",
        value ? "ToggleSwitch-switchOn left-0 bg-primary-main" : "bg-grey-400",
        !value && (smallVersion ? "-left-3" : "-left-3.5"),
      )}>
        <div className={classNames(
          "ToggleSwitch-handle rounded-full bg-always-white",
          smallVersion ? "ml-3 size-3" : "ml-3.5 size-4",
        )} />
      </div>
    </div>
  );
}

export default ToggleSwitch;
