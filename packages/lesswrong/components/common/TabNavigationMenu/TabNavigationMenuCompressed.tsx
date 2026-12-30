import React from 'react';
import TabNavigationMenuItems from './TabNavigationMenuItems';
import { TabNavigationMenuContext } from './TabNavigationMenuContext';

const TabNavigationMenuCompressed = ({onClickSection}: {
  onClickSection: () => void,
}) => {
  return (
    <div className="flex h-full w-[55px] flex-col border-r border-grey-alpha/10 bg-grey-100 text-grey-600">
      <TabNavigationMenuContext.Provider value={{variant: 'compressed', onClickItem: onClickSection}}>
        <TabNavigationMenuItems />
      </TabNavigationMenuContext.Provider>
    </div>
  )
};

export default TabNavigationMenuCompressed;


