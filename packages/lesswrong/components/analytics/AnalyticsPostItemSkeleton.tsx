import React from "react";
import classNames from "classnames";

const PLACEHOLDER_CLASSES = "h-2.5 animate-[profile-image-loader_1.8s_infinite] rounded-sm bg-placeholder-gradient bg-size-[300%_100%]";

export const AnalyticsPostItemSkeleton = ({className}: {
  className?: string,
}) => {
  return (
    <div className={classNames(
      "flex h-[65px] flex-col justify-center border border-grey-200 py-3 pr-1 pl-3",
      className,
    )}>
      <div className={classNames(PLACEHOLDER_CLASSES, "mb-2 w-[268px]")} />
      <div className={classNames(PLACEHOLDER_CLASSES, "w-[145px]")} />
    </div>
  );
}

export default AnalyticsPostItemSkeleton;
