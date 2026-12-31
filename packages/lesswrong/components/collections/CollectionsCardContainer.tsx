import React, { ReactNode } from 'react';

const CollectionsCardContainer = ({children}: {
  children: ReactNode,
}) => {
  return <div className="flex flex-wrap max-md:mt-0 max-md:w-auto max-md:flex-col max-md:items-center max-md:p-0">
      { children }
  </div>
}

export default CollectionsCardContainer;


