import React from 'react';

const SettingsSection = ({ title, description, children }: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) => {
  return (
    <div className="mt-7 first:mt-0">
      <h4 className="mb-2 pl-0.5 text-[12px] font-semibold tracking-[0.08em] text-grey-500 uppercase">{title}</h4>
      {description && <div className="mb-2.5 pl-0.5 text-[13px] leading-[1.5] text-grey-500">{description}</div>}
      <div className="rounded-[8px] border border-grey-alpha/10 bg-panel-default px-4 py-1 shadow-default">
        {children}
      </div>
    </div>
  );
};

export default SettingsSection;
