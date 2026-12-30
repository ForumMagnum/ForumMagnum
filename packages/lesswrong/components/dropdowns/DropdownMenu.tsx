import React, { ReactNode } from "react";

const DropdownMenu = ({children, className}: {
  children: ReactNode,
  className?: string,
}) => {
  return (
    <div className={className}>
      {children}
    </div>
  );
}

export default DropdownMenu;
