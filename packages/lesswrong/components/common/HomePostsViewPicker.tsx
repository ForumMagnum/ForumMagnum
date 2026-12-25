import React, { useState } from 'react';
import classNames from 'classnames';
import { Menu } from '@/components/widgets/Menu';
import { breakpoints } from '@/lib/breakpoints';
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
  dropdownButton: {
    display: 'flex',
    alignItems: 'center',
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    lineHeight: '23px',
    fontWeight: 500,
    padding: '3px 8px 3px 10px',
    border: theme.palette.greyBorder('1px', 0.2),
    borderRadius: 3,
    background: theme.palette.panelBackground.bannerAdTranslucent,
    color: theme.palette.grey[600],
    cursor: 'pointer',
    '&:hover': {
      borderColor: theme.palette.greyAlpha(0.4),
      color: theme.palette.grey[1000],
    },
    [breakpoints.down('xs')]: {
      fontSize: 13,
      padding: '2px 6px 2px 8px',
    },
  },
  dropdownButtonActive: {
    color: theme.palette.grey[900],
  },
  dropdownButtonIcon: {
    marginLeft: 3,
    height: 16,
    width: 16,
  },
  dropdownChevron: {
    marginLeft: 8,
    height: 12,
    width: 12,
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
      <LWTooltip title={selectedView.description} placement="top" disabled={isOpen} hideOnTouchScreens>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          className={classNames(classes.dropdownButton, { [classes.dropdownButtonActive]: isActive })}
        >
          {selectedView.label}
          {selectedView.showLabsIcon && <ForumIcon icon="LabBeaker" className={classes.dropdownButtonIcon} />}
          {selectedView.showSparkleIcon && <ForumIcon icon="Sparkle" className={classes.dropdownButtonIcon} />}
          <ForumIcon icon="ThickChevronDown" className={classes.dropdownChevron} />
        </button>
      </LWTooltip>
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
