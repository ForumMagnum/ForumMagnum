"use client";

import React, { useEffect, useState } from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { type NavigateFunction, useNavigate, useSubscribedLocation } from '@/lib/routeUtil';
import IconButton from '@/lib/vendor/@material-ui/core/src/IconButton';
import withErrorBoundary from './withErrorBoundary';
import { isSearchEnabled } from '../../lib/search/searchUtil';
import ForumIcon from './ForumIcon';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { useGlobalKeydown } from './withGlobalKeydown';
import SearchModal from '../search/SearchModal';
import { isSearchModalOpen, withSearchModalOpen } from '../search/searchPageUrl';
import { useStateResetOn } from '../hooks/useStateResetOn';
import { useEventListener } from '../hooks/useEventListener';
import { isCommandPaletteRoute } from '@/lib/routeChecks';
import { headerButtonStyles } from '../layout/headerButtonStyles';
import { env } from '@/lib/vendor/ckeditor5-util/env';
import classNames from 'classnames';

const styles = defineStyles('SearchBar', (theme: ThemeType) => ({
  root: {display: 'flex', alignItems: 'center', minWidth: 48, flexShrink: 0},
  searchIcon: {'--icon-size': '24px'},
  searchIconButton: {
    color: theme.palette.header.text,
    flexShrink: 0,
  },
}));

export type SearchBarStyles = typeof styles;

function writeSearchModalOpen(navigate: NavigateFunction, open: boolean) {
  if (isSearchModalOpen(window.location.search) === open) return;
  navigate(({location}) => ({...location, search: withSearchModalOpen(location.search, open)}), {replace: true, skipRouter: true});
}

function afterPaint(run: () => void): () => void {
  let timer: number|undefined;
  const frame = requestAnimationFrame(() => {timer = window.setTimeout(run);});
  return () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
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
  const headerButtonClasses = useStyles(headerButtonStyles);
  const navigate = useNavigate();
  const pathname = useSubscribedLocation(({pathname}) => pathname);
  const urlOpen = useSubscribedLocation(({location}) => isSearchModalOpen(location.search));
  const [inputOpen, setInputOpen] = useStateResetOn(urlOpen, pathname);
  useEffect(() => {
    if (!inputOpen) return;
    return afterPaint(() => writeSearchModalOpen(navigate, true));
  }, [inputOpen, pathname, navigate]);
  useEffect(() => {
    if (urlOpen && isSearchModalOpen(window.location.search)) setInputOpen(true);
  }, [urlOpen, setInputOpen]);
  useEventListener('popstate', () => setInputOpen(isSearchModalOpen(window.location.search)));
  const [mounted, setMounted] = useState(false);
  useEffect(() => {setMounted(true);}, []);
  useEffect(() => {onSetIsActive(inputOpen);}, [inputOpen, onSetIsActive]);
  const closeSearch = () => {
    setInputOpen(false);
    writeSearchModalOpen(navigate, false);
  };
  const handleSearchTap = () => setInputOpen(true);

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
      onClick={handleSearchTap} className={classNames(headerButtonClasses.button, headerButtonClasses.iconPadding, classes.searchIconButton)}>
      <ForumIcon icon="Search" className={classes.searchIcon} />
    </IconButton>
    {mounted && inputOpen && <SearchModal key={pathname} onClose={closeSearch} onFollowLink={() => setInputOpen(false)} />}
  </div>;
};

export default registerComponent('SearchBar', SearchBar, {
  hocs: [withErrorBoundary],
  areEqual: 'auto',
});
