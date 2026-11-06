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
        "tw:flex tw:cursor-pointer tw:items-center tw:gap-3 tw:px-2 tw:py-1.5 tw:font-sans tw:text-[14px] tw:font-medium tw:select-none tw:hover:bg-grey-100",
        className,
      )}
    >
      <div className={classNames(
        "tw:inline tw:size-4 tw:rounded-sm",
        selected ? "tw:-mr-px tw:ml-px" : "tw:border tw:border-grey-300",
      )}>
        {selected && <ForumIcon icon="CheckSmall" className="tw:-ml-px tw:text-primary-main tw:[--icon-size:16px]" />}
      </div>
      {label}
    </div>
  );
}

export default PeopleDirectorySelectOption;


