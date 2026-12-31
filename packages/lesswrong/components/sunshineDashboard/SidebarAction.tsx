import classNames from 'classnames';
import { safeForDarkMode } from '@/components/hooks/defineStyles';
import React from 'react';
import LWTooltip from "../common/LWTooltip";

const SidebarAction = ({children, title, warningHighlight, onClick}: {
  children?: React.ReactNode,
  title: string,
  warningHighlight?: boolean,
  onClick: () => void,
}) => {
  return <LWTooltip title={title} placement="bottom">
    <div onClick={onClick} className="group/sidebar-action mr-4 cursor-pointer opacity-40 hover:opacity-80">
      {children}
      {warningHighlight && <div className={classNames(
        "pointer-events-none absolute top-0 right-0 hidden h-full w-[250px] group-hover/sidebar-action:block",
        safeForDarkMode("bg-[rgba(255,50,0,0.2)]"),
      )}/>}
    </div>
  </LWTooltip>
}

export default SidebarAction;


