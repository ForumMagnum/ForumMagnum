import React from 'react';
import SimpleDivider from "../../widgets/SimpleDivider";
import { useTabNavigationMenuContext } from './TabNavigationMenuContext';

const TabNavigationDivider = () => {
  const { variant } = useTabNavigationMenuContext();

  switch (variant) {
    case 'full':
      return <div className="mt-3 mb-5 ml-[60px] w-[50px] border-b border-grey-alpha/20 bg-transparent dark:bg-grey-1000" />;
    case 'iconOnly':
      return null;
    case 'compressed':
      return <SimpleDivider className="my-2" />;
  }
};

export default TabNavigationDivider;
