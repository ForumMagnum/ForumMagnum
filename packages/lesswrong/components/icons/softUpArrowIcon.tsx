import React from "react";

export const SoftUpArrowIcon = ({width=9, height=6, ...props}: {
  width?: number,
  height?: number
  className?: string,
  onClick?: React.MouseEventHandler<SVGElement>,
  onMouseDown?: React.MouseEventHandler<SVGElement>,
}) => {
  return (
    <svg width={width} height={height} viewBox="0 0 9 6" fill="currentColor" {...props}>
      <use href="/icons/votes.svg#arrow" />
    </svg>
  );
}
