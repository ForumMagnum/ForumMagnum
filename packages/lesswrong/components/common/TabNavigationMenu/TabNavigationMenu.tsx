import React from 'react';
import TabNavigationMenuItems from './TabNavigationMenuItems';
import { TabNavigationMenuContext } from './TabNavigationMenuContext';
import { AnalyticsContext, useTracking } from "../../../lib/analyticsEvents";
import classNames from 'classnames';

const TabNavigationMenu = ({ onClickSection, transparentBackground, iconOnlyNavigationEnabled }: {
  onClickSection?: () => void,
  transparentBackground?: boolean,
  iconOnlyNavigationEnabled?: boolean,
}) => {
  const { captureEvent } = useTracking()
  const iconOnly = !!iconOnlyNavigationEnabled;
  const handleClick = (itemId: string) => {
    captureEvent(`${itemId}NavClicked`)
    onClickSection?.()
  }

  return (
      <AnalyticsContext pageSectionContext="navigationMenu">
        <div className={classNames(
          "flex flex-col pt-[15px]",
          iconOnly ? "w-16 max-w-16 items-center justify-start px-0" : "max-w-[250px] justify-around",
          transparentBackground && "z-10 bg-panel-banner-ad-translucent backdrop-filter-none dark:backdrop-blur-[4px]",
        )}>
          <TabNavigationMenuContext.Provider value={{
            variant: iconOnly ? 'iconOnly' : 'full',
            onClickItem: handleClick,
          }}>
            <TabNavigationMenuItems />
          </TabNavigationMenuContext.Provider>
        </div>
    </AnalyticsContext>  )
};

export default TabNavigationMenu;
