import React, { useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { useDisableBodyScroll } from '@/components/hooks/useDisableBodyScroll';
import { useGlobalKeydown } from '../common/withGlobalKeydown';
import LWDialog from '../common/LWDialog';
import { useSearch } from './useSearch';
import SearchLayout, { searchFilterPanelTransition, searchFilterPanelWidth } from './SearchLayout';
import { keepsArrowKeys } from './useSearchPageNavigation';
import { breakpoints } from '@/lib/breakpoints';
import { isSpecialClick } from '@/lib/utils/eventUtils';

const styles = defineStyles('SearchModal', (theme: ThemeType) => ({
  paper: {
    position: 'static',
    margin: 0,
    maxHeight: 'none',
    backgroundColor: 'transparent',
    boxShadow: 'none',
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
    pointerEvents: 'none',
    // Open filters take the room on the left, so the results keep their width from md up.
    transition: `padding-left ${searchFilterPanelTransition}`,
    '@media (prefers-reduced-motion: reduce)': {transition: 'none'},
    [breakpoints.up('md')]: {
      paddingRight: `clamp(0px, calc(100% - ${600 + searchFilterPanelWidth}px), 12px)`,
      '&:has($frameWide)': {paddingLeft: 0},
    },
    [breakpoints.down('sm')]: {
      padding: 'max(8px, env(safe-area-inset-top)) 8px 8px',
      alignItems: 'stretch',
      '& $frameWide': {maxWidth: 600},
    },
  },
  frame: {
    position: 'relative',
    isolation: 'isolate',
    width: '100%',
    maxWidth: 600,
    transition: `max-width ${searchFilterPanelTransition}`,
    '@media (prefers-reduced-motion: reduce)': {transition: 'none'},
    height: '100%',
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    pointerEvents: 'auto',
  },
  // Exactly the filter column wider, so the results keep their width while it opens.
  frameWide: {maxWidth: 600 + searchFilterPanelWidth},
  closeButton: {
    ...theme.typography.body2,
    border: 'none',
    background: 'transparent',
    color: theme.palette.text.normal,
    cursor: 'pointer',
    minHeight: 44,
    padding: '0 8px',
    flexShrink: 0,
    '&:focus-visible': {outline: `1px solid ${theme.palette.grey[500]}`},
  },
  dialogFrame: {position: 'relative', flex: 1, minHeight: 0, display: 'flex'},
  dialog: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
    borderRadius: theme.borderRadius.small,
    backgroundColor: theme.palette.background.paper,
    color: theme.palette.text.normal,
    boxShadow: `0 8px 40px ${theme.palette.boxShadowColor(0.3)}`,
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


function followsInAppLink(event: React.MouseEvent<HTMLDivElement>): boolean {
  if (isSpecialClick(event)) return false;
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement) || link.target || link.origin !== window.location.origin) return false;
  const onlyChangesFragment = link.pathname === window.location.pathname && link.search === window.location.search;
  return !onlyChangesFragment;
}

const SearchDialog = ({onClose, onFollowLink}: {onClose: () => void, onFollowLink: () => void}) => {
  const classes = useStyles(styles);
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

  return <div ref={viewportRef} className={classes.viewport}>
    <div className={classNames(classes.frame, {[classes.frameWide]: search.filterPanel.open})} role="dialog" aria-modal="true" aria-label="Search" onKeyDown={containSearchFocus}
      onClick={(event) => followsInAppLink(event) && onFollowLink()}>
      <div className={classes.dialogFrame}>
        <div className={classes.dialog}>
          <SearchLayout search={search} presentation="modal" autoFocus={false}
            searchBoxEnd={<button type="button" className={classes.closeButton} aria-label="Close search" onClick={onClose}>Close</button>} />
        </div>
      </div>
    </div>
  </div>;
};

const SearchModal = ({onClose, onFollowLink}: {onClose: () => void, onFollowLink: () => void}) => {
  const classes = useStyles(styles);
  useDisableBodyScroll();
  return <LWDialog open onClose={onClose} maxWidth={false} paperClassName={classes.paper} backdrop="dim" backdropFadeDurationMs={150}>
    <SearchDialog onClose={onClose} onFollowLink={onFollowLink} />
  </LWDialog>;
};

export default SearchModal;
