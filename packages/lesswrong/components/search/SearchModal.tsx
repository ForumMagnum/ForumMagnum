import React, { useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { createPortal } from 'react-dom';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { useGlobalKeydown } from '../common/withGlobalKeydown';
import { useIsAboveBreakpoint } from '@/components/hooks/useScreenWidth';
import { useSearch } from './useSearch';
import { searchPageStyles } from './searchPageStyles';
import SearchLayout, { SearchFilterTab } from './SearchLayout';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles('SearchModal', (theme: ThemeType) => ({
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: theme.zIndexes.modal,
    backgroundColor: theme.palette.greyAlpha(0.2),
  },
  viewport: {
    position: 'absolute',
    left: 0,
    right: 0,
    display: 'flex',
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
    padding: '12px 12px 12px 152px',
    boxSizing: 'border-box',
    height: 'var(--search-viewport-height, 100dvh)',
    top: 'var(--search-viewport-top, 0px)',
    [breakpoints.down('sm')]: {
      padding: 'max(8px, env(safe-area-inset-top)) 8px 8px',
      alignItems: 'stretch',
    },
  },
  frame: {
    position: 'relative',
    isolation: 'isolate',
    width: '100%',
    maxWidth: 600,
    transition: 'max-width 320ms cubic-bezier(0.2, 0, 0, 1)',
    '@media (prefers-reduced-motion: reduce)': {transition: 'none'},
    height: '100%',
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
  },
  frameWide: {maxWidth: 1200},
  filterTabSlot: {
    position: 'absolute', left: 0, right: 0, top: 0, zIndex: -1,
    [breakpoints.down('sm')]: {
      '& button': {
        '&:hover, &:focus-visible': {transform: 'none'},
      },
    },
  },
  dialogFrame: {position: 'relative', flex: 1, minHeight: 0, display: 'flex'},
  dialog: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
    borderRadius: 6,
    backgroundColor: theme.palette.background.paper,
    color: theme.palette.text.normal,
    boxShadow: `0 8px 40px ${theme.palette.boxShadowColor(0.3)}`,
    [breakpoints.down('sm')]: {
      borderRadius: '6px 6px 0 0',
    },
  },
}));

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

const focusRestoringKeys = ['Tab', 'ArrowDown', 'ArrowUp'];

const SearchModal = ({onClose}: {onClose: () => void}) => {
  const classes = useStyles(styles);
  const pageClasses = useStyles(searchPageStyles);
  const search = useSearch('modal');
  const isDesktop = useIsAboveBreakpoint('md');
  const viewportRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [previousFocus] = useState(() => document.activeElement);
  const {inputRef} = search;
  const focusInput = () => inputRef.current?.focus({preventScroll: true});

  useEffect(() => {
    const root = document.documentElement;
    const previousScrollbarGutter = root.style.scrollbarGutter;
    const previousOverflow = document.body.style.overflow;
    if (window.innerWidth > root.clientWidth && !getComputedStyle(root).scrollbarGutter?.includes('stable')) {
      root.style.scrollbarGutter = 'stable';
    }
    document.body.style.overflow = 'hidden';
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
      document.body.style.overflow = previousOverflow;
      root.style.scrollbarGutter = previousScrollbarGutter;
      viewport?.removeEventListener('resize', updateViewport);
      viewport?.removeEventListener('scroll', updateViewport);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({preventScroll: true});
    };
  }, [previousFocus, inputRef]);

  useGlobalKeydown((event) => {
    const frame = frameRef.current;
    if (!frame || event.defaultPrevented || event.isComposing) return;
    const focusOnBody = document.activeElement === document.body;
    if (!focusOnBody && !frame.contains(document.activeElement)) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    } else if (focusOnBody && focusRestoringKeys.includes(event.key)) {
      event.preventDefault();
      focusInput();
    }
  });

  return createPortal(<div className={classes.backdrop} onClick={event => {
    if (event.target === event.currentTarget || event.target === viewportRef.current) onClose();
  }}>
    <div ref={viewportRef} className={classes.viewport}>
      <div ref={frameRef} className={classNames(classes.frame, {[classes.frameWide]: search.filterPanel.open})} role="dialog" aria-modal="true" aria-label="Search" onKeyDown={containSearchFocus}>
        <div className={classes.dialogFrame}>
          <div className={classes.filterTabSlot}>
            {isDesktop && <SearchFilterTab panel={search.filterPanel} className={pageClasses.filterTabModal} />}
          </div>
          <div className={classes.dialog}>
            <SearchLayout search={search} className={pageClasses.modal} autoFocus={false} compact scrollsInside
              searchBoxEnd={<button type="button" className={pageClasses.closeButton} aria-label="Close search" onClick={onClose}>✕</button>} />
          </div>
        </div>
      </div>
    </div>
  </div>, document.body);
};

export default SearchModal;
