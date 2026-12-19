"use client";

import React, { useEffect, useState } from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { useNavigate, useSubscribedLocation } from '@/lib/routeUtil';
import type { RouterLocation } from '@/lib/routeChecks/parseRoute';
import IconButton from '@/lib/vendor/@material-ui/core/src/IconButton';
import withErrorBoundary from './withErrorBoundary';
import { isSearchEnabled } from '../../lib/search/searchUtil';
import ForumIcon from './ForumIcon';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { useGlobalKeydown } from './withGlobalKeydown';
import SearchModal from '../search/SearchModal';
import { useIsSearchModalOpen, withSearchModalOpen } from '../search/searchPageUrl';
import { isCommandPaletteRoute } from '@/lib/routeChecks';
import { headerIconButtonStyles } from '../layout/headerButtonStyles';
import { env } from '@/lib/vendor/ckeditor5-util/env';

const styles = defineStyles('SearchBar', (theme: ThemeType) => ({
  root: {display: 'flex', alignItems: 'center', minWidth: 48, flexShrink: 0},
  searchIcon: {'--icon-size': '24px'},
  searchIconButton: {
    ...headerIconButtonStyles(theme),
    color: theme.palette.header.text,
    flexShrink: 0,
  },
}));

function navigateWithSearchModalOpen(open: boolean) {
  return ({location}: RouterLocation) => ({...location, search: withSearchModalOpen(location.search, open)});
}

// On Apple platforms Ctrl-K deletes to the end of the line in text fields.
function hasPrimaryModifier(event: KeyboardEvent): boolean {
  return env.isMac || env.isiOS ? event.metaKey : event.ctrlKey;
}

const SearchBar = ({onSetIsActive}: {
  onSetIsActive: (active: boolean) => void,
}) => {
  const classes = useStyles(styles);
  const navigate = useNavigate();
  const pathname = useSubscribedLocation(({pathname}) => pathname);
  // The modal opens and closes from local state, in the render of the click
  // or keypress itself. The URL only mirrors it (for reloads and shared
  // links): a URL change reaches React after the router has rerendered the
  // page in a transition, too late to open on.
  const urlOpen = useIsSearchModalOpen();
  const [inputOpen, setInputOpen] = useState(urlOpen);
  const [followedUrlOpen, setFollowedUrlOpen] = useState(urlOpen);
  if (urlOpen !== followedUrlOpen) {
    setFollowedUrlOpen(urlOpen);
    setInputOpen(urlOpen);
  }
  const [mounted, setMounted] = useState(false);
  useEffect(() => {setMounted(true);}, []);
  useEffect(() => {onSetIsActive(inputOpen);}, [inputOpen, onSetIsActive]);
  const setSearchOpen = (open: boolean) => {
    setInputOpen(open);
    // After the paint: scripts that listen for history changes (analytics) run inside replaceState.
    requestAnimationFrame(() => setTimeout(() => {
      navigate(navigateWithSearchModalOpen(open), {replace: true, skipRouter: true});
    }));
  };
  const closeSearch = () => setSearchOpen(false);
  const handleSearchTap = () => setSearchOpen(true);

  useGlobalKeydown((event) => {
    if (event.defaultPrevented || !isSearchEnabled() || event.isComposing
      || !hasPrimaryModifier(event) || event.altKey || event.shiftKey
      || event.key.toLowerCase() !== 'k') {
      return;
    }
    if (isCommandPaletteRoute(pathname)) {
      return;
    }
    if (event.target instanceof HTMLElement && event.target.isContentEditable) {
      return;
    }
    event.preventDefault();
    if (event.repeat) return;
    if (inputOpen) {
      closeSearch();
    } else {
      handleSearchTap();
    }
  });

  if (!isSearchEnabled()) return null;

  return <div className={classes.root}>
    <IconButton aria-label="Search" aria-haspopup="dialog" aria-expanded={inputOpen}
      aria-keyshortcuts="Meta+k Control+k"
      onClick={handleSearchTap} className={classes.searchIconButton}>
      <ForumIcon icon="Search" className={classes.searchIcon} />
    </IconButton>
    {mounted && inputOpen && <SearchModal key={pathname} onClose={closeSearch} />}
  </div>;
};

export default registerComponent('SearchBar', SearchBar, {
  hocs: [withErrorBoundary],
  areEqual: 'auto',
});
