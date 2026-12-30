import React from 'react';
import { useLocation } from '../../../lib/routeUtil';
import classNames from 'classnames';
import TabNavigationMenu from './TabNavigationMenu';
import { getCommunityPath } from '@/lib/pathConstants';

const NavigationStandalone = ({ sidebarHidden, iconOnlyNavigation }: {
  sidebarHidden: boolean,
  iconOnlyNavigation: boolean,
}) => {
  const { location } = useLocation();

  const background = location.pathname === getCommunityPath();

  return <div>
    <Slide slidIn={!sidebarHidden}>
      <div className={classNames(
        "w-[250px] max-md:hidden",
        background && "bg-panel-translucent3",
        iconOnlyNavigation && "max-[1425px]:w-16",
      )}>
        <div className="max-[1425px]:hidden">
          <TabNavigationMenu
            iconOnlyNavigationEnabled={false}
          />
        </div>
        {iconOnlyNavigation && <div className="hidden max-[1425px]:block">
          <TabNavigationMenu
            iconOnlyNavigationEnabled
          />
        </div>}
      </div>
    </Slide>
  </div>
}

const Slide = ({slidIn, children}: {
  slidIn: boolean,
  children: React.ReactNode
}) => {
  return <div className="relative">
    <div className={classNames("relative transition-[left] duration-300 ease-in-out", slidIn ? "left-0" : "-left-full")}>
      {children}
    </div>
  </div>
}

export default NavigationStandalone;
