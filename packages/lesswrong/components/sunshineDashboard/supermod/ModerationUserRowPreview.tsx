import React from 'react';

const ModerationUserRowPreview = ({title, text}: {title?: string | null, text: string | undefined}) => {
  return <div className="flex flex-row gap-2">
    {title && <div className="text-[14px] whitespace-nowrap">{title}</div>}
    <div className="truncate text-[13px] text-grey-600">{text}</div>
  </div>
}

export default ModerationUserRowPreview;
