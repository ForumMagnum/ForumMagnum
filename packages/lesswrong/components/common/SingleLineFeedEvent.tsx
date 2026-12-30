import React from 'react'
import classNames from 'classnames';
import { Paper }from '@/components/widgets/Paper';
import LWTooltip from "./LWTooltip";

const SingleLineFeedEvent = ({expands=false, expanded=false, setExpanded, frame, icon, tooltip=null, children}: {
  expands?: boolean,
  expanded?: boolean,
  setExpanded?: (expanded: boolean) => void,
  frame?: boolean,
  icon?: React.ReactNode,
  tooltip?: React.ReactNode,
  children: React.ReactNode,
}) => {
  function handleClick() {
    if (expands) {
      setExpanded?.(true);
    }
  }

  const contents = <div className={classNames("my-2 flex w-full type-body2", expands && !expanded && "cursor-pointer")} onClick={handleClick}>
    {icon && <div className={classNames("mr-3 shrink-0 grow-0", frame ? "mt-3" : "mt-1")}>{icon}</div>}
    <div className={classNames(
      "relative inline-block min-w-0 shrink grow",
      frame && "my-0 rounded-sm border border-grey-alpha/10 bg-panel-default px-3 pt-1.5 pb-3 text-dim60",
    )}>
      {children}
    </div>
  </div>
  
  if (tooltip) {
    return <LWTooltip
      className="w-full"
      title={<Paper className="max-w-[400px] p-4">
        {tooltip}
      </Paper>}
      tooltip={false} placement="bottom-end"
    >
      {contents}
    </LWTooltip>
  } else {
    return contents;
  }
}

export default SingleLineFeedEvent;


