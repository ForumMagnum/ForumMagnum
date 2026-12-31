import React from "react";
import classNames from "classnames";

type PillType = 'read' | 'quickTake';

const pillLabels: Record<PillType, string> = {
  read: 'Read',
  quickTake: 'Quick Take',
};

const UltraFeedMetaInfoPill = ({
  type,
  readStyles,
  className,
}: {
  type: PillType;
  readStyles?: boolean;
  className?: string;
}) => {
  const useReadStyles = readStyles || type === 'read';

  return (
    <span 
      className={classNames(
        "ml-auto inline-block h-[22px] self-center rounded-[4px] border px-1.5 py-0.5 text-[12px] leading-[1.4] font-medium max-md:leading-[1.2]",
        useReadStyles ? "border-grey-600 text-grey-800" : "border-grey-400 text-grey-600",
        className,
      )}
    >
      {pillLabels[type]}
    </span>
  );
};

export default UltraFeedMetaInfoPill;
