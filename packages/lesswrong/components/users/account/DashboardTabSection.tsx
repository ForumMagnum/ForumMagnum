import React from 'react';

const DashboardTabSection = ({label, controls, children}: {
  label: string,
  /** Shown beside the label, at the right edge */
  controls?: React.ReactNode,
  children: React.ReactNode,
}) => {
  return <div className="mb-8">
    <div className="mb-2 flex items-start justify-between">
      <div className="text-[13px] font-semibold tracking-[0.05em] text-grey-600 uppercase">{label}</div>
      {controls}
    </div>
    {children}
  </div>;
};

export const DashboardTabDivider = () => <div className="my-6 border-t border-grey-alpha/8" />;

export default DashboardTabSection;
