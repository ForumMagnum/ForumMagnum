import React from 'react';
import ForumIcon from "./ForumIcon";

const WarningBanner = ({message, action}: {
  message: string,
  action?: React.ReactNode,
}) => {
  return <div className="tw:mb-2 tw:flex tw:justify-between tw:gap-x-2 tw:rounded-[4px] tw:bg-warning-translucent tw:px-2 tw:py-2.5 tw:font-sans tw:text-[14px] tw:leading-5 tw:font-medium tw:text-warning">
    <ForumIcon icon="Warning" className="tw:translate-y-[3px] tw:[--icon-size:16px]" />
    <div className="tw:grow tw:[&_a]:underline" dangerouslySetInnerHTML={{__html: message}} />
    {action && <div className="tw:shrink-0 tw:self-center">{action}</div>}
  </div>
}

export default WarningBanner;


