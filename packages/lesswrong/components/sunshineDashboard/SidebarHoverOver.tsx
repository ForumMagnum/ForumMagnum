import React from 'react';
import LWPopper from "../common/LWPopper";
import type { HoverAnchor } from "../common/withHover";

const SidebarHoverOver = ({children, hover, anchorEl, width=500}: {
  children: React.ReactNode,
  hover: boolean,
  anchorEl: HoverAnchor|null,
  width?: number,
}) => {
  return <LWPopper className="relative z-3!" open={hover} anchorEl={anchorEl} placement="left-start" allowOverflow>
    <div className="relative overflow-hidden border border-grey-alpha/10 bg-grey-50 p-4 shadow-[-3px_0_5px_0_--alpha(var(--lw-color-grey-alpha)/10%)]" style={{width:width}}>
      { children }
    </div>
  </LWPopper>
};

export default SidebarHoverOver;


