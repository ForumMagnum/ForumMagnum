"use client";

import React, { useEffect, useState } from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { type NavigateFunction, useNavigate, useSubscribedLocation } from '@/lib/routeUtil';
import IconButton from '@/lib/vendor/@material-ui/core/src/IconButton';
import withErrorBoundary from './withErrorBoundary';
import { isSearchEnabled } from '../../lib/search/searchUtil';
import ForumIcon from './ForumIcon';
import { useGlobalKeydown } from './withGlobalKeydown';
import SearchModal from '../search/SearchModal';
import { isSearchModalOpen, withSearchModalOpen } from '../search/searchPageUrl';
import { useStateResetOn } from '../hooks/useStateResetOn';
import { useEventListener } from '../hooks/useEventListener';
import { isCommandPaletteRoute } from '@/lib/routeChecks';
import { HEADER_BUTTON_CLASSES } from '../layout/headerButtonStyles';
import { env } from '@/lib/vendor/ckeditor5-util/env';
import classNames from 'classnames';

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

  return <div className="flex min-w-12 shrink-0 items-center">
    <IconButton aria-label="Search" aria-haspopup="dialog" aria-expanded={inputOpen}
      aria-keyshortcuts="Meta+k Control+k"
      onClick={handleSearchTap} className={classNames(HEADER_BUTTON_CLASSES, "shrink-0 px-3 py-1.5 text-header")}>
      <ForumIcon icon="Search" className="SearchBar-searchIcon [--icon-size:24px]" />
    </IconButton>
    {mounted && inputOpen && <SearchModal key={pathname} onClose={closeSearch} onFollowLink={() => setInputOpen(false)} />}
  </div>;
};

export default registerComponent('SearchBar', SearchBar, {
  hocs: [withErrorBoundary],
  areEqual: 'auto',
});
