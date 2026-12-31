import React, { useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { useDisableBodyScroll } from '@/components/hooks/useDisableBodyScroll';
import { useGlobalKeydown } from '../common/withGlobalKeydown';
import LWDialog from '../common/LWDialog';
import { useSearch } from './useSearch';
import SearchLayout from './SearchLayout';
import { SEARCH_FILTER_PANEL_TRANSITION_CLASSES } from './SearchPageFilters';
import { keepsArrowKeys } from './useSearchPageNavigation';
import { isSpecialClick } from '@/lib/utils/eventUtils';

const focusableSelector = 'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';

function isSearchControlVisible(element: HTMLElement): boolean {
  for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) {
    const style = getComputedStyle(ancestor);
    if (ancestor.hidden || style.display === 'none' || style.visibility === 'hidden') return false;
  }
  return true;
}

function containSearchFocus(event: React.KeyboardEvent<HTMLDivElement>) {
  if (event.key !== 'Tab' || event.defaultPrevented) return;
  const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(focusableSelector))
    .filter(isSearchControlVisible);
  const first = controls[0];
  const last = controls[controls.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first?.focus();
  }
}


function followsInAppLink(event: React.MouseEvent<HTMLDivElement>): boolean {
  if (isSpecialClick(event)) return false;
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement) || link.target || link.origin !== window.location.origin) return false;
  const onlyChangesFragment = link.pathname === window.location.pathname && link.search === window.location.search;
  return !onlyChangesFragment;
}

const SearchDialog = ({onClose, onFollowLink}: {onClose: () => void, onFollowLink: () => void}) => {
  const search = useSearch('modal', null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [previousFocus] = useState(() => document.activeElement);
  const {inputRef} = search;
  const focusInput = () => inputRef.current?.focus({preventScroll: true});

  useEffect(() => {
    inputRef.current?.focus({preventScroll: true});
    const viewport = window.visualViewport;
    const updateViewport = () => {
      if (!viewport) return;
      if (viewport.scale !== 1) {
        viewportRef.current?.style.removeProperty('--search-viewport-height');
        viewportRef.current?.style.removeProperty('--search-viewport-top');
        return;
      }
      viewportRef.current?.style.setProperty('--search-viewport-height', `${viewport.height}px`);
      viewportRef.current?.style.setProperty('--search-viewport-top', `${viewport.offsetTop}px`);
    };
    updateViewport();
    viewport?.addEventListener('resize', updateViewport);
    viewport?.addEventListener('scroll', updateViewport);
    return () => {
      viewport?.removeEventListener('resize', updateViewport);
      viewport?.removeEventListener('scroll', updateViewport);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({preventScroll: true});
    };
  }, [previousFocus, inputRef]);

  useGlobalKeydown((event) => {
    if (event.defaultPrevented || event.isComposing) return;
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp')
      && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
      && !keepsArrowKeys(event.target, inputRef.current)) {
      event.preventDefault();
      search.navigation.move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Tab' && document.activeElement === document.body) {
      event.preventDefault();
      focusInput();
    }
  });

  return <div ref={viewportRef} className={classNames(
    "pointer-events-none absolute inset-x-0 top-[var(--search-viewport-top,0px)] box-border flex h-[var(--search-viewport-height,100dvh)] items-start justify-end py-3 max-md:items-stretch max-md:px-2 max-md:pt-[max(8px,env(safe-area-inset-top))] max-md:pb-2 md:pr-[clamp(0px,calc(100%_-_944px),12px)]",
    // Open filters take the room on the left, so the results keep their width from md up.
    search.filterPanel.open ? "md:pl-0" : "md:pl-[152px]",
    "transition-[padding-left]",
    SEARCH_FILTER_PANEL_TRANSITION_CLASSES,
  )}>
    <div className={classNames(
      "pointer-events-auto relative isolate flex h-full min-h-0 w-full flex-col transition-[max-width]",
      SEARCH_FILTER_PANEL_TRANSITION_CLASSES,
      // Exactly the filter column wider (its 340px and a 4px gap, in SearchLayout), so the results
      // keep their width while it opens.
      search.filterPanel.open ? "max-w-[944px] max-md:max-w-[600px]" : "max-w-[600px]",
    )} role="dialog" aria-modal="true" aria-label="Search" onKeyDown={containSearchFocus}
      onClick={(event) => followsInAppLink(event) && onFollowLink()}>
      <div className="relative flex min-h-0 flex-1">
        <div className="min-h-0 flex-1 overflow-hidden rounded-sm bg-paper text-normal shadow-[0_8px_40px_--alpha(var(--lw-color-grey-alpha)/30%)]">
          <SearchLayout search={search} presentation="modal" autoFocus={false}
            searchBoxEnd={<button type="button" className="min-h-11 shrink-0 cursor-pointer border-none bg-transparent px-2 py-0 type-body2 text-normal focus-visible:outline focus-visible:outline-grey-500" aria-label="Close search" onClick={onClose}>Close</button>} />
        </div>
      </div>
    </div>
  </div>;
};

const SearchModal = ({onClose, onFollowLink}: {onClose: () => void, onFollowLink: () => void}) => {
  useDisableBodyScroll();
  return <LWDialog open onClose={onClose} maxWidth={false} paperClassName="tw-static m-0! max-h-none bg-transparent shadow-none" backdrop="dim" backdropFadeDurationMs={150}>
    <SearchDialog onClose={onClose} onFollowLink={onFollowLink} />
  </LWDialog>;
};

export default SearchModal;
