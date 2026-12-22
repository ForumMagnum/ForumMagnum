import React from 'react';
import TabNavigationMenuItems from './TabNavigationMenuItems';
import { TabNavigationMenuContext } from './TabNavigationMenuContext';
import { AnalyticsContext, useTracking } from "../../../lib/analyticsEvents";
import classNames from 'classnames';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

export const TAB_NAVIGATION_MENU_WIDTH = 250
export const TAB_NAVIGATION_MENU_ICON_ONLY_WIDTH = 64

const styles = defineStyles("TabNavigationMenu", (theme: ThemeType) => ({
    root: {
      display: "flex",
      flexDirection: "column",
      maxWidth: TAB_NAVIGATION_MENU_WIDTH,
      paddingTop: 15,
      justifyContent: "space-around",
    },
    iconOnlyRoot: {
      maxWidth: TAB_NAVIGATION_MENU_ICON_ONLY_WIDTH,
      width: TAB_NAVIGATION_MENU_ICON_ONLY_WIDTH,
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: "flex-start",
      alignItems: "center",
    },
    navSidebarTransparent: {
      zIndex: 10,
      background: theme.palette.panelBackground.bannerAdTranslucent,
      backdropFilter: theme.palette.filters.bannerAdBlurMedium
    },
}));

const TabNavigationMenu = ({ onClickSection, transparentBackground, iconOnlyNavigationEnabled }: {
  onClickSection?: () => void,
  transparentBackground?: boolean,
  iconOnlyNavigationEnabled?: boolean,
}) => {
  const classes = useStyles(styles);
  const { captureEvent } = useTracking()
  const iconOnly = !!iconOnlyNavigationEnabled;
  const handleClick = (itemId: string) => {
    captureEvent(`${itemId}NavClicked`)
    onClickSection?.()
  }

  return (
      <AnalyticsContext pageSectionContext="navigationMenu">
        <div className={classNames(classes.root, {
          [classes.iconOnlyRoot]: iconOnly,
          [classes.navSidebarTransparent]: transparentBackground,
        })}>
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


