import React from 'react';
import { conditionalVisibilityModes, ConditionalVisibilitySettings } from './conditionalVisibility';

const ShowBlockVisibilityCondition = ({options, children}: {
  options: ConditionalVisibilitySettings
  children: React.ReactNode
}) => {
  const mode = conditionalVisibilityModes[options?.type];
  if (!mode) return null;

  return <div className="m-2 rounded-[4px] border border-grey-alpha/20 p-2">
    <div className="mb-2">
      {('inverted' in options && options.inverted) ? "!" : ""}
      {(options.type === "ifPathBeforeOrAfter") && (options.order==="before" ? "If before " : "If after")}
      <span className="font-bold">{options.type !== "ifPathBeforeOrAfter" && mode.label}</span>
      {('otherPage' in options) ? options.otherPage : ""}
    </div>
    <div>
      {children}
    </div>
  </div>
}

export default ShowBlockVisibilityCondition;


