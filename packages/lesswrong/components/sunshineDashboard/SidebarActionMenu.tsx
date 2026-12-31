import React from 'react';

const SidebarActionMenu = ({children}: {
  children: React.ReactNode,
}) => {
  return <div className="absolute top-0 right-0 z-3 flex h-full items-center bg-grey-50 pl-4">
    {children}
  </div>
};

export default SidebarActionMenu


