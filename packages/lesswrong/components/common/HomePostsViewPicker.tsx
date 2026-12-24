import React, { useState } from 'react';
import classNames from 'classnames';
import { Menu } from '@/components/widgets/Menu';
import { defineStyles, useStyles } from '../hooks/useStyles';
import ForumIcon from './ForumIcon';
import LWTooltip from './LWTooltip';
import { MenuItem } from './Menus';
import TabButton from './TabButton';

const styles = defineStyles("HomePostsViewPicker", (theme: ThemeType) => ({
  root: {
    display: 'flex',
    columnGap: 8,
    whiteSpace: 'nowrap',
  },
  menu: {
    marginTop: 35,
  },
  menuItem: {
    minWidth: 120,
  },
  selectedMenuItem: {
    fontWeight: 600,
  },
  menuItemIcon: {
    marginLeft: 4,
    height: 16,
    width: 16,
  },
  selectedIcon: {
    marginLeft: 'auto',
    paddingLeft: 12,
    boxSizing: 'content-box',
    height: 16,
    width: 16,
    color: theme.palette.primary.main,
  },
}));

export interface TabRecord {
  name: string,
  label: string,
  description?: string,
  showLabsIcon?: boolean,
  showSparkleIcon?: boolean,
  defaultTab?: boolean
}

const standaloneTabNames = ['forum-bookmarks'];

const ViewDropdown = ({ views, selectedView, isActive, onSelect }: {
  views: TabRecord[],
  selectedView: TabRecord,
  isActive: boolean,
  onSelect: (name: string) => void,
}) => {
  const classes = useStyles(styles);
  const [anchorEl, setAnchorEl] = useState<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  return <>
    <div ref={setAnchorEl}>
      <TabButton
        label={selectedView.label}
        isActive={isActive}
        onClick={() => setIsOpen(!isOpen)}
        description={selectedView.description}
        showLabsIcon={selectedView.showLabsIcon}
        showSparkleIcon={selectedView.showSparkleIcon}
        dropdownOpen={isOpen}
      />
    </div>
    <Menu open={isOpen} anchorEl={anchorEl} onClose={() => setIsOpen(false)} className={classes.menu}>
      {views.map(view => {
        const isSelected = isActive && view.name === selectedView.name;
        return <LWTooltip key={view.name} title={view.description} placement="right" As="div" inlineBlock={false} hideOnTouchScreens>
          <MenuItem
            onClick={() => onSelect(view.name)}
            className={classNames(classes.menuItem, { [classes.selectedMenuItem]: isSelected })}
          >
            {view.label}
            {view.showLabsIcon && <ForumIcon icon="LabBeaker" className={classes.menuItemIcon} />}
            {view.showSparkleIcon && <ForumIcon icon="Sparkle" className={classes.menuItemIcon} />}
            {isSelected && <ForumIcon icon="Check" className={classes.selectedIcon} />}
          </MenuItem>
        </LWTooltip>
      })}
    </Menu>
  </>;
}

const HomePostsViewPicker = ({ tabs, selectedTab, onSelectTab }: {
  tabs: TabRecord[],
  selectedTab: string,
  onSelectTab: (name: string) => void,
}) => {
  const classes = useStyles(styles);
  const [previousView, setPreviousView] = useState<string | null>(null);

  const views = tabs.filter(tab => !standaloneTabNames.includes(tab.name));
  const standaloneTabs = tabs.filter(tab => standaloneTabNames.includes(tab.name));

  const activeView = views.find(view => view.name === selectedTab);
  const displayedView = activeView
    ?? views.find(view => view.name === previousView)
    ?? views.find(view => view.defaultTab)
    ?? views[0];

  const selectTab = (name: string) => {
    if (activeView) {
      setPreviousView(activeView.name);
    }
    onSelectTab(name);
  };

  const buttonTabs = views.length > 1 ? standaloneTabs : tabs;

  return <div className={classes.root}>
    {views.length > 1 && <ViewDropdown
      views={views}
      selectedView={displayedView}
      isActive={!!activeView}
      onSelect={selectTab}
    />}
    {buttonTabs.map(tab => <TabButton
      key={tab.name}
      label={tab.label}
      isActive={tab.name === selectedTab}
      onClick={() => selectTab(tab.name)}
      description={tab.description}
      showLabsIcon={tab.showLabsIcon}
      showSparkleIcon={tab.showSparkleIcon}
    />)}
  </div>;
}

export default HomePostsViewPicker;
