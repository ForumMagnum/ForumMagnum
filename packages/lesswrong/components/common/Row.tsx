import React from 'react';

export const Row = ({justifyContent="space-between", alignItems="center", children, gap=0}: {
  alignItems?: "flex-start" | "flex-end" | "center" | "baseline" | "stretch",
  justifyContent?: "flex-start" | "flex-end" | "center" | "space-between" | "space-around" | "space-evenly" | "stretch",
  children: React.ReactNode,
  gap?: number
}) => {
  return <div className="flex items-center" style={{justifyContent, alignItems, gap}}>
    {children}
  </div>;
}

export default Row;


