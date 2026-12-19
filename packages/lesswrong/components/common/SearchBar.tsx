"use client";

import React, { useEffect, useRef, useState } from 'react';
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
import { isSearchModalOpen, useIsSearchModalOpen, withSearchModalOpen } from '../search/searchPageUrl';
import { useStateResetOn } from '../hooks/useStateResetOn';
import { useEventListener } from '../hooks/useEventListener';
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

function afterPaint(run: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>|undefined;
  const frame = requestAnimationFrame(() => {timer = setTimeout(run);});
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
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
  // or keypress itself: a URL change reaches React only after the router has
  // rerendered the page in a transition. The URL mirrors the state (for
  // reloads and shared links) and the state follows the URL when something
  // else changes it: another page, back and forward, a link to this page.
  const urlOpen = useIsSearchModalOpen();
  const [inputOpen, setInputOpen] = useStateResetOn(urlOpen, pathname);
  const pendingUrlWrite = useRef<(() => void)|null>(null);
  const dropUrlWrite = () => {
    pendingUrlWrite.current?.();
    pendingUrlWrite.current = null;
  };
  const setSearchOpen = (open: boolean) => {
    setInputOpen(open);
    dropUrlWrite();
    if (isSearchModalOpen(window.location.search) === open) return;
    // After the paint: scripts that listen for history changes (analytics) run inside replaceState.
    pendingUrlWrite.current = afterPaint(() => {
      pendingUrlWrite.current = null;
      navigate(navigateWithSearchModalOpen(open), {replace: true, skipRouter: true});
    });
  };
  useEventListener('popstate', () => {
    dropUrlWrite();
    setInputOpen(isSearchModalOpen(window.location.search));
  });
  useEffect(() => {
    if (!pendingUrlWrite.current) setInputOpen(isSearchModalOpen(window.location.search));
  }, [urlOpen, setInputOpen]);
  useEffect(() => () => {
    pendingUrlWrite.current?.();
    pendingUrlWrite.current = null;
  }, [pathname]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {setMounted(true);}, []);
  useEffect(() => {onSetIsActive(inputOpen);}, [inputOpen, onSetIsActive]);
  const closeSearch = () => setSearchOpen(false);
  // A link to this page changes no pathname, and the router may not have
  // reported the open yet, so nothing else would close the modal. The
  // navigation replaces the URL: writing it here would cancel the navigation.
  const closeForLinkToThisPage = () => {
    dropUrlWrite();
    setInputOpen(false);
  };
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
    {mounted && inputOpen && <SearchModal key={pathname} onClose={closeSearch} onFollowLinkToThisPage={closeForLinkToThisPage} />}
  </div>;
};

export default registerComponent('SearchBar', SearchBar, {
  hocs: [withErrorBoundary],
  areEqual: 'auto',
});
