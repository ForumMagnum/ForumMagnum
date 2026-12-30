import React, { ReactNode } from 'react';
import { useHover } from './withHover';
import classNames from 'classnames';
import LWPopper from "./LWPopper";

 // Should be an odd number
const TOOLTIP_PLACEMENT_CLASSES = {
  top: "mb-2",
  right: "ml-2",
  bottom: "mt-2",
  left: "mr-2",
};

const ARROW_PLACEMENT_CLASSES = {
  top: "bottom-0 left-1/2 after:-ml-2 after:border-t-lw-tertiary-main",
  right: "top-1/2 -left-4 after:-mt-2 after:border-r-lw-tertiary-main",
  bottom: "-top-4 left-1/2 after:-ml-2 after:border-b-lw-tertiary-main",
  left: "top-1/2 right-0 after:-mt-2 after:border-l-lw-tertiary-main",
};

const HANDLE_PLACEMENT_CLASSES = {
  top: "top-0 left-1/2",
  right: "top-1/2 -right-1",
  bottom: "-bottom-1 left-1/2",
  left: "top-1/2 left-0",
};

const NewFeatureTooltip = ({children, title = 'New feature!', placement = 'left'}: {
  children?: ReactNode,
  title?: string,
  placement?: 'top'|'right'|'left'|'bottom',
}) => {
  const { hover, everHovered, anchorEl, eventHandlers } = useHover({
    eventProps: {
      pageElementContext: 'newFeatureHovered',
      title,
    },
  });
  return (
    <span className="relative inline-block">
      {everHovered &&
        <LWPopper
          placement={placement}
          open={hover}
          anchorEl={anchorEl}
          tooltip
          allowOverflow={false}
          clickable={false}
          className={classNames(TOOLTIP_PLACEMENT_CLASSES[placement], "bg-lw-tertiary-main!")}
        >
          <div className="max-w-[250px] max-[801px]:max-w-[180px]">{title}</div>
          <div className={classNames(
            ARROW_PLACEMENT_CLASSES[placement],
            "absolute bg-lw-tertiary-main after:absolute after:border-8 after:border-transparent",
          )} />
        </LWPopper>
      }
      {children}
      <div
        className={classNames(
          HANDLE_PLACEMENT_CLASSES[placement],
          "absolute -mt-1 mr-0 mb-0 -ml-1 size-[9px] cursor-pointer rounded-full bg-lw-tertiary-main [@media_(max-width:450px),(hover:none)]:hidden",
        )}
        {...eventHandlers}
      />
    </span>
  );
}

export default NewFeatureTooltip;


