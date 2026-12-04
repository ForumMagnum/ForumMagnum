import React from 'react';
import { useLocation } from '../../../lib/routeUtil';
import classNames from 'classnames';
import TabNavigationMenu, { TAB_NAVIGATION_MENU_WIDTH } from './TabNavigationMenu';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { getCommunityPath } from '@/lib/pathConstants';
import { breakpoints } from '@/lib/breakpoints';

const ICON_ONLY_NAVIGATION_WIDTH = 64;
export const ICON_ONLY_NAVIGATION_BREAKPOINT = 1424;
const ICON_ONLY_NAVIGATION_BESIDE_WIDE_BANNER_BREAKPOINT = 1680;

export type IconOnlyNavigationMode = 'standard' | 'besideWideBanner';

const styles = defineStyles("NavigationStandalone", (theme: ThemeType) => ({
  sidebar: {
    width: TAB_NAVIGATION_MENU_WIDTH,
    [breakpoints.down('sm')]: {
      display: "none"
    }
  },
  iconOnlySidebar: {
    [`@media (max-width: ${ICON_ONLY_NAVIGATION_BREAKPOINT}px)`]: {
      width: ICON_ONLY_NAVIGATION_WIDTH,
    },
  },
  iconOnlyBesideWideBanner: {
    [`@media (max-width: ${ICON_ONLY_NAVIGATION_BESIDE_WIDE_BANNER_BREAKPOINT}px)`]: {
      width: ICON_ONLY_NAVIGATION_WIDTH,
      '& $fullNavigation': { display: 'none' },
      '& $iconOnlyNavigation': { display: 'block' },
    },
  },
  navSidebarTransparent: {
    zIndex: 10,
  },
  background: {
    background: theme.palette.panelBackground.translucent3,
  },
  fullNavigation: {
    [`@media (max-width: ${ICON_ONLY_NAVIGATION_BREAKPOINT}px)`]: {
      display: "none",
    },
  },
  iconOnlyNavigation: {
    display: "none",
    [`@media (max-width: ${ICON_ONLY_NAVIGATION_BREAKPOINT}px)`]: {
      display: "block",
    },
  },
}))

const NavigationStandalone = ({ sidebarHidden, iconOnlyNavigation }: {
  sidebarHidden: boolean,
  iconOnlyNavigation?: IconOnlyNavigationMode,
}) => {
  const classes = useStyles(styles);
  const { location } = useLocation();

  const background = location.pathname === getCommunityPath();

  return <div>
    <Slide slidIn={!sidebarHidden}>
      <div className={classNames(classes.sidebar, {
        [classes.background]: background,
        [classes.iconOnlySidebar]: !!iconOnlyNavigation,
        [classes.iconOnlyBesideWideBanner]: iconOnlyNavigation === 'besideWideBanner',
      })}>
        <div className={classes.fullNavigation}>
          <TabNavigationMenu
            iconOnlyNavigationEnabled={false}
          />
        </div>
        {iconOnlyNavigation && <div className={classes.iconOnlyNavigation}>
          <TabNavigationMenu
            iconOnlyNavigationEnabled
          />
        </div>}
      </div>
    </Slide>
  </div>
}

const slideStyles = defineStyles("Slide", (theme: ThemeType) => ({
  wrapper: {
    position: "relative",
  },
  slider: {
    transition: "left 0.3s ease-in-out",
    position: "relative",
  },
  slidOut: {
    left: "-100%",
  },
  slidIn: {
    left: 0,
  },
}));

const Slide = ({slidIn, children}: {
  slidIn: boolean,
  children: React.ReactNode
}) => {
  const classes = useStyles(slideStyles);
  return <div className={classes.wrapper}>
    <div className={classNames(classes.slider, {
      [classes.slidOut]: !slidIn,
      [classes.slidIn]: slidIn,
    })}>
      {children}
    </div>
  </div>
}

export default NavigationStandalone;


