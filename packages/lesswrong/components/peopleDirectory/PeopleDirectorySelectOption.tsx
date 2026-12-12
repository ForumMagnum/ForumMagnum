import React, { useCallback } from "react";
import { MultiSelectState } from "../hooks/useMultiSelect";
import { useTracking } from "../../lib/analyticsEvents";
import classNames from "classnames";
import ForumIcon from "../common/ForumIcon";

const PeopleDirectorySelectOption = ({state, className}: {
  state: MultiSelectState,
  className?: string,
}) => {
  const {value, label, selected, onToggle} = state;
  const {captureEvent} = useTracking({
    eventType: "selectOptionToggle",
    eventProps: {
      value,
      label,
      oldValue: selected,
      newValue: !selected,
    },
  });

  const onClick = useCallback(() => {
    onToggle();
    captureEvent();
  }, [onToggle, captureEvent]);
  return (
    <div
      onClick={onClick}
      className={classNames(
        "flex cursor-pointer items-center gap-3 px-2 py-1.5 font-sans text-[14px] font-medium select-none hover:bg-grey-100",
        className,
      )}
    >
      <div className={classNames(
        "inline size-4 rounded-sm",
        selected ? "-mr-px ml-px" : "border border-grey-300",
      )}>
        {selected && <ForumIcon icon="CheckSmall" className="-ml-px text-primary-main [--icon-size:16px]" />}
      </div>
      {label}
    </div>
  );
}

export default PeopleDirectorySelectOption;


