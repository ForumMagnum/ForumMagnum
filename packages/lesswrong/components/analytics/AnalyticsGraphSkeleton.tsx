import React, { ReactNode } from "react";
import { ANALYTICS_GRAPH_CLASSES, ANALYTICS_GRAPH_CONTROLS_CLASSES, ANALYTICS_GRAPH_CONTROL_FIELDS_CLASSES } from "./AnalyticsGraph";
import classNames from "classnames";

const PLACEHOLDER_CLASSES = "h-2.5 animate-[profile-image-loader_1.8s_infinite] rounded-sm bg-placeholder-gradient bg-size-[300%_100%]";

export const AnalyticsGraphSkeleton = ({dateOptionDropdown}: {
  dateOptionDropdown?: ReactNode,
}) => {
  const overallStat = (
    <div className="flex flex-col items-center text-[13px] font-medium">
      <div className={classNames(PLACEHOLDER_CLASSES, "mb-5 w-20")} />
      <div className={classNames(PLACEHOLDER_CLASSES, "w-[60px]")} />
    </div>
  );

  const fieldLabel = (
    <div className={classNames(PLACEHOLDER_CLASSES, "mt-2 ml-5 w-[68px]")} />
  );

  return (
    <div className={classNames(ANALYTICS_GRAPH_CLASSES, "overflow-hidden!")}>
      <div className="mb-1.5">
        {dateOptionDropdown}
      </div>
      <div className={ANALYTICS_GRAPH_CONTROLS_CLASSES}>
        <div className="flex grow gap-8">
          {overallStat}
          {overallStat}
        </div>
        <div className={ANALYTICS_GRAPH_CONTROL_FIELDS_CLASSES}>
          {fieldLabel}
          {fieldLabel}
          {fieldLabel}
          {fieldLabel}
        </div>
      </div>
      <div className={classNames(PLACEHOLDER_CLASSES, "mt-5 mb-0.5 ml-3.5 h-[300px]! w-[calc(100%_-_14px)]")} />
    </div>
  );
}

export default AnalyticsGraphSkeleton;
