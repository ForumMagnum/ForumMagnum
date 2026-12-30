import classNames from 'classnames';
import React, { useId } from 'react';

interface SearchFilterRowProps {
  label: string;
  summary?: string;
  active: boolean;
  onReset: () => void;
  children?: React.ReactNode;
}

export default function SearchFilterRow({label, summary, active, onReset, children}: SearchFilterRowProps) {
  const labelId = useId();
  return <div className={classNames(
    "mb-5 last:mb-2",
    // In the narrow panel above the hits a label sits close to its control, and sections closer still.
    "max-md:mb-3",
  )} role="group" aria-labelledby={labelId}>
    <div className="flex min-h-8 min-w-0 items-center gap-2 px-2.5 py-0 type-body2 max-md:min-h-5">
      <span id={labelId} className="min-w-[82px] text-[13px] font-medium text-normal">{label}</span>
      {summary && <span className={classNames(
        "min-w-0 flex-initial truncate text-[13px]",
        active ? "text-primary-main" : "text-dim",
      )}>{summary}</span>}
      {active && <button type="button" className={classNames(
        "min-h-8 shrink-0 cursor-pointer rounded-[4px] border-none bg-transparent px-2 py-0 type-body2 text-primary-main focus-visible:outline focus-visible:outline-grey-500",
        // Its tap target reaches past the narrow header instead of growing it when it appears.
        "max-md:mx-0 max-md:-my-1.5",
      )} aria-label={`Reset ${label.toLowerCase()}`} onClick={onReset}>Reset</button>}
    </div>
    {children !== undefined && <div className="min-w-0 px-2.5 pt-1 pb-0 max-md:pt-0.5">{children}</div>}
  </div>;
}
