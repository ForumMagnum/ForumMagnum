import React from 'react';
import ForumIcon from "./ForumIcon";

const WarningBanner = ({message, action}: {
  message: string,
  action?: React.ReactNode,
}) => {
  return <div className="mb-2 flex justify-between gap-x-2 rounded-[4px] bg-warning-translucent px-2 py-2.5 font-sans text-[14px] leading-5 font-medium text-warning">
    <ForumIcon icon="Warning" className="translate-y-[3px] [--icon-size:16px]" />
    <div className="grow [&_a]:underline" dangerouslySetInnerHTML={{__html: message}} />
    {action && <div className="shrink-0 self-center">{action}</div>}
  </div>
}

export default WarningBanner;


