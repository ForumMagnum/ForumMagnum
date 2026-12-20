import { createContext, useContext } from 'react';

interface TabNavigationMenuContextValue {
  variant: 'full' | 'iconOnly' | 'compressed',
  onClickItem: (itemId: string) => void,
}

export const TabNavigationMenuContext = createContext<TabNavigationMenuContextValue | null>(null);

export function useTabNavigationMenuContext(): TabNavigationMenuContextValue {
  const context = useContext(TabNavigationMenuContext);
  if (!context) {
    throw new Error('useTabNavigationMenuContext must be used within a TabNavigationMenuContext provider');
  }
  return context;
}
