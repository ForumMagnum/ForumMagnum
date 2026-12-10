"use client";
import React, { useRef } from 'react';
import classNames from 'classnames';
import ChevronDoubleRightIcon from '@heroicons/react/20/solid/ChevronDoubleRightIcon';
import AdjustmentsHorizontalIcon from '@heroicons/react/20/solid/AdjustmentsHorizontalIcon';
import { isSearchEnabled } from '@/lib/search/searchUtil';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';
import { HEADER_PINNED_PROPERTY } from '@/components/layout/Header';
import { useIsAboveBreakpoint } from '@/components/hooks/useScreenWidth';
import SearchPageResults from './SearchPageResults';
import SearchQueryInput from './SearchQueryInput';
import ForumIcon from '../common/ForumIcon';
import SearchKindBar, { toggleSearchKind } from './SearchKindBar';
import SearchPageFilters from './SearchPageFilters';
import SingleUsersItem from '../form-components/SingleUsersItem';
import type { Search, SearchFilterPanelState } from './useSearch';

const modalSidebarWidth = 340;
const modalColumnGap = 4;
const modalSidebarDuration = '320ms';
export const searchFilterPanelTransition = `${modalSidebarDuration} cubic-bezier(0.2, 0, 0, 1)`;
export const searchFilterPanelWidth = modalSidebarWidth + modalColumnGap;

const shownHeaderHeight = () => `calc(var(${HEADER_PINNED_PROPERTY}, 0) * var(--header-height))`;

const styles = defineStyles("SearchLayout", (theme: ThemeType) => ({
  root: {
    width: "100%",
    margin: "auto",
    marginTop: -theme.spacing.mainLayoutPaddingTop,
    padding: "0 24px 64px",
    boxSizing: "border-box",
    [breakpoints.down('sm')]: {
      marginTop: -10,
      padding: "0 8px 40px",
    },
  },
  modal: {
    '--header-height': '0px',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    maxHeight: '100%',
    minHeight: 0,
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    margin: 0,
    padding: 0,
    '&::-webkit-scrollbar, & $hits::-webkit-scrollbar': {
      width: 12,
    },
    '&::-webkit-scrollbar-track, & $hits::-webkit-scrollbar-track': {
      marginBottom: 6,
    },
    '&::-webkit-scrollbar-thumb, & $hits::-webkit-scrollbar-thumb': {
      backgroundColor: theme.palette.greyAlpha(0.45),
      borderRadius: 6,
      border: '2px solid transparent',
      backgroundClip: 'padding-box',
    },
    // While the sidebar's column grows or shrinks, its rows keep their full
    // width and get clipped, instead of being laid out again at every width.
    // On close they stay visible until the column has shrunk.
    '& $sidebar': {
      minWidth: 0,
      overflowX: 'hidden',
      transition: 'visibility 0s',
      '& > *': {minWidth: modalSidebarWidth - 16},
      '&[hidden]': {
        display: 'block', visibility: 'hidden',
        transition: `visibility 0s ${modalSidebarDuration}`,
        [breakpoints.down('sm')]: {display: 'none'},
      },
      '@media (prefers-reduced-motion: reduce)': {transition: 'none', '&[hidden]': {transition: 'none'}},
      position: 'static',
      alignSelf: 'start',
      maxHeight: 'calc(100% - 8px)',
      marginTop: 8,
      padding: '0 0 4px',
      scrollbarGutter: 'auto',
    },
    '& $searchBoxRow': {gap: 8, marginBottom: 4},
    '& $topBar': {position: 'static', padding: '8px 12px 4px 0', backgroundColor: theme.palette.background.paper},
    '& $searchInputArea': {padding: '2px 10px', gap: '4px 6px'},
    '& $kinds': {margin: 0, padding: '2px 0', gap: 0},
    '& $layout': {
      flex: 1,
      gap: modalColumnGap,
      minHeight: 200,
      padding: '0 0 0 12px',
      overflow: 'hidden',
      alignItems: 'stretch',
      gridTemplateRows: 'minmax(0, 1fr)',
      gridTemplateColumns: `${modalSidebarWidth}px minmax(0, 1fr)`,
      transition: `grid-template-columns ${searchFilterPanelTransition}, column-gap ${searchFilterPanelTransition}`,
      '@media (prefers-reduced-motion: reduce)': {transition: 'none'},
      gridTemplateAreas: '"sidebar results"',
    },
    // Only the hits scroll, so the search bar stays put above them.
    '& $results': {display: 'flex', flexDirection: 'column', minHeight: 0},
    '& $hits': {
      flex: 1,
      minHeight: 0,
      overflowY: 'auto',
      overscrollBehavior: 'contain',
      padding: '0 12px 12px 0',
      '& [data-search-key]': {scrollMarginTop: 8},
    },
    [breakpoints.up('md')]: {
      '& $kinds': {gap: 4},
      '& $kinds > button': {flex: '1 1 0', justifyContent: 'center', maxWidth: 160},
    },
    [breakpoints.down('sm')]: {
      margin: 0,
      padding: '0 max(8px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left))',
      '& $layout': {
        height: 'auto',
        flex: '0 0 auto',
        minHeight: 0,
        padding: 0,
        overflow: 'visible',
        alignItems: 'start',
        gridTemplateRows: 'none',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gridTemplateAreas: '"controls" "sidebar" "hits"',
      },
      '& $results': {display: 'contents'},
      '& $hits': {display: 'contents'},
      '& $topBar': {padding: '8px 0 4px'},
      '& $sidebar': {maxHeight: 'none', marginTop: 0},
      '& $searchBoxRow': {gap: 4},
    },
  },
  filterTab: {
    ...theme.typography.body2,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-start',
    minHeight: 40, width: 40, padding: '0 10px', gap: 8,
    overflow: 'hidden', whiteSpace: 'nowrap', flexShrink: 0,
    border: 'none', borderRadius: '0 4px 4px 0', background: 'transparent',
    color: theme.palette.text.dim, cursor: 'pointer',
    transition: 'width 200ms ease-out, background-color 200ms ease-out',
    '&:hover, &:focus-visible': {
      width: 144,
      backgroundColor: theme.palette.greyAlpha(0.04),
      '& $filterTabLabel': {opacity: 1},
    },
    '&:focus-visible': {outline: `2px solid ${theme.palette.primary.main}`, outlineOffset: -2},
    '&[aria-expanded="true"]': {width: 144, '& $filterTabLabel': {opacity: 1}},
    '@media (hover: none)': {width: 144, '& $filterTabLabel': {opacity: 1}},
    [breakpoints.down('sm')]: {
      width: '100%', minHeight: 44, marginTop: 4, borderRadius: 4,
      backgroundColor: theme.palette.greyAlpha(0.04),
      '& $filterTabLabel': {opacity: 1},
      '& $filterTabIcon': {transform: 'rotate(90deg)'},
      '&:hover, &:focus-visible, &[aria-expanded="true"]': {width: '100%'},
      '&[aria-expanded="true"] $filterTabIcon': {transform: 'rotate(-90deg)'},
    },
    '@media (prefers-reduced-motion: reduce)': {transition: 'none'},
  },
  filtersButton: {
    ...theme.typography.body2,
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    minHeight: 32,
    padding: "2px 12px",
    flexShrink: 0,
    fontSize: 14,
    fontWeight: 500,
    whiteSpace: "nowrap",
    border: "none",
    borderRadius: 3,
    background: "transparent",
    color: theme.palette.tab.inactive.text,
    cursor: "pointer",
    "&:hover": {backgroundColor: theme.palette.greyAlpha(0.08), color: theme.palette.tab.inactive.hover.text},
    "&:focus-visible": {outline: `2px solid ${theme.palette.primary.main}`, outlineOffset: -2},
    '&[aria-expanded="true"]': {backgroundColor: theme.palette.greyAlpha(0.08), color: theme.palette.text.normal},
  },
  filtersButtonIcon: {width: 16, height: 16},
  filterTabModal: {
    position: 'absolute', right: 'calc(100% - 104px)', top: 8,
    width: 144, padding: '0 10px', borderRadius: '4px 0 0 4px',
    backgroundColor: theme.palette.background.paper,
    boxShadow: `-4px 2px 12px ${theme.palette.boxShadowColor(0.12)}`,
    transition: 'transform 220ms cubic-bezier(0.2, 0, 0, 1)',
    '& $filterTabIcon': {transform: 'rotate(180deg)'},
    '&:hover, &:focus-visible': {
      transform: 'translateX(-104px)',
      backgroundColor: theme.palette.background.paper,
    },
    '&[aria-expanded="true"]': {
      '& $filterTabLabel': {opacity: 0},
      '& $filterTabIcon': {transform: 'rotate(0deg)'},
      '&:hover $filterTabLabel, &:focus-visible $filterTabLabel': {opacity: 1},
    },
    '@media (prefers-reduced-motion: reduce)': {transition: 'none'},
  },
  filterTabLabel: {
    opacity: 0, fontSize: 13, transition: 'opacity 150ms ease-out',
    '@media (prefers-reduced-motion: reduce)': {transition: 'none'},
  },
  filterTabIcon: {
    width: 20, height: 20, flexShrink: 0, transition: 'transform 200ms ease-out',
    '@media (prefers-reduced-motion: reduce)': {transition: 'none'},
  },
  filterTabIconOpen: {transform: 'rotate(180deg)'},
  topBar: {
    position: "sticky",
    top: shownHeaderHeight(),
    transition: "top 200ms ease-in-out",
    '@media (prefers-reduced-motion: reduce)': {transition: 'none'},
    zIndex: 10,
    boxSizing: "border-box",
    padding: "16px 0 12px",
    [breakpoints.down('sm')]: {
      gridArea: "controls",
      position: "static",
    },
    backgroundColor: `var(--page-background, ${theme.palette.background.default})`,
  },
  layout: {
    display: "grid",
    gridTemplateColumns: "minmax(340px, 1fr) minmax(0, 760px) minmax(0, 1fr)",
    gridTemplateAreas: '"sidebar results ."',
    gap: 24,
    alignItems: "start",
    "@media (max-width: 1399px)": {
      gridTemplateColumns: "340px minmax(0, 760px)",
      gridTemplateAreas: '"sidebar results"',
      justifyContent: "center",
    },
    [breakpoints.down('sm')]: {
      gridTemplateColumns: "minmax(0, 1fr)",
      gridTemplateAreas: '"controls" "sidebar" "hits"',
      gridAutoRows: "max-content",
      alignContent: "start",
      gap: 8,
    },
  },
  sidebar: {
    gridArea: "sidebar",
    "&[hidden]": {display: "none"},
    position: "sticky",
    top: `calc(${shownHeaderHeight()} + 16px)`,
    transition: "top 200ms ease-in-out, max-height 200ms ease-in-out",
    '@media (prefers-reduced-motion: reduce)': {transition: 'none'},
    marginTop: 16,
    width: "100%",
    maxWidth: 360,
    justifySelf: "end",
    boxSizing: "border-box",
    maxHeight: `calc(100dvh - ${shownHeaderHeight()} - 32px)`,
    overflowY: "auto",
    overscrollBehavior: "contain",
    scrollbarGutter: "stable",
    padding: "4px 0 8px",
    backgroundColor: theme.palette.background.paper,
    borderRadius: 4,
    zIndex: 9,
    [breakpoints.down('sm')]: {
      position: "static",
      maxWidth: "none",
      maxHeight: "none",
      overflow: "visible",
      scrollbarGutter: "auto",
      marginTop: 0,
    },
  },
  filtersClosed: {
    '&$modal $layout': {
      gridTemplateColumns: '0px minmax(0, 1fr)',
      gridTemplateAreas: '"sidebar results"',
      columnGap: 0,
      [breakpoints.down('sm')]: {
        rowGap: 0,
        gridTemplateColumns: 'minmax(0, 1fr)',
        gridTemplateAreas: '"controls" "hits"',
      },
    },
    '& $layout': {
      gridTemplateColumns: 'minmax(0, 760px)',
      gridTemplateAreas: '"results"',
      justifyContent: 'center',
      [breakpoints.down('sm')]: {
        gridTemplateColumns: 'minmax(0, 1fr)',
        gridTemplateAreas: '"controls" "hits"',
      },
    },
  },
  hits: {
    [breakpoints.down('sm')]: {display: "contents"},
  },
  results: {
    gridArea: "results",
    minWidth: 0,
    [breakpoints.down('sm')]: {
      display: "contents",
    },
  },
  searchBoxRow: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
  },
  searchInputArea: {
    minWidth: 0,
    flex: 1,
    display: "flex",
    alignItems: "center",
    minHeight: 44,
    flexWrap: "wrap",
    gap: "4px 10px",
    padding: "2px 14px",
    boxSizing: "border-box",
    borderRadius: 3,
    backgroundColor: theme.palette.greyAlpha(0.04),
  },
  searchIcon: {
    fontSize: 20,
    flexShrink: 0,
    color: theme.palette.text.dim,
  },
  input: {
    minWidth: 0,
    ...theme.typography.body2,
    flex: "1 1 120px",
    height: 38,
    padding: 0,
    border: "none",
    outline: "none",
    background: "transparent",
    color: theme.palette.text.normal,
    fontSize: 16,
    "&::placeholder": {color: theme.palette.text.dim, opacity: 1},
    "&::-webkit-search-cancel-button": {
      WebkitAppearance: "none",
      width: 16,
      height: 16,
      cursor: "pointer",
      backgroundColor: theme.palette.text.dim,
      mask: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 16 16\'%3E%3Cpath d=\'M4 4l8 8M12 4l-8 8\' stroke=\'currentColor\' stroke-width=\'1.5\' stroke-linecap=\'round\'/%3E%3C/svg%3E") center / contain no-repeat',
    },
    "-webkit-appearance": "none",
  },
  authorPills: {
    display: "flex",
    flexWrap: "wrap",
    gap: 6,
    maxWidth: "100%",
    minWidth: 0,
  },
  kindsRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  kinds: {
    flex: "1 1 auto",
    minWidth: 0,
    marginTop: 4,
    marginBottom: 4,
    justifyContent: "flex-start",
    gap: 6,
    '& > button': {borderRadius: 3, fontWeight: 500},
    '& > button[aria-checked="false"]': {
      color: theme.palette.tab.inactive.text,
      '&:hover': {color: theme.palette.tab.inactive.hover.text},
    },
    [breakpoints.down('sm')]: {
      margin: 0,
      padding: "16px 0",
      gap: 4,
    },
  },
}));

export function SearchFilterTab({panel, presentation}: {panel: SearchFilterPanelState, presentation: 'page' | 'modal'}) {
  const classes = useStyles(styles);
  return (
    <button type="button" className={classNames(classes.filterTab, {[classes.filterTabModal]: presentation === 'modal'})} aria-label="Filter results"
      aria-expanded={panel.open} aria-controls={panel.id}
      onClick={panel.toggleOpen}>
      <ChevronDoubleRightIcon aria-hidden="true" className={classNames(classes.filterTabIcon, {[classes.filterTabIconOpen]: panel.open})} />
      <span className={classes.filterTabLabel}>filter results</span>
    </button>
  );
}

function SearchFiltersButton({panel}: {panel: SearchFilterPanelState}) {
  const classes = useStyles(styles);
  return (
    <button type="button" className={classes.filtersButton} aria-expanded={panel.open} aria-controls={panel.id}
      onClick={panel.toggleOpen}>
      <AdjustmentsHorizontalIcon aria-hidden="true" className={classes.filtersButtonIcon} />
      Filters
    </button>
  );
}

interface SearchLayoutProps {
  search: Search,
  presentation: 'page' | 'modal',
  autoFocus: boolean,
  searchBoxEnd?: React.ReactNode,
}

export default function SearchLayout({search, presentation, autoFocus, searchBoxEnd}: SearchLayoutProps) {
  const classes = useStyles(styles);
  const isDesktop = useIsAboveBreakpoint('md');
  const isModal = presentation === 'modal';
  const rootRef = useRef<HTMLDivElement>(null);
  const hitsRef = useRef<HTMLDivElement>(null);
  const {state, setState, inputRef} = search;

  if (!isSearchEnabled()) {
    return <div className={classes.root}>
      Search is disabled (ElasticSearch not configured on server)
    </div>;
  }

  const scrollRoot = isModal ? (isDesktop ? hitsRef : rootRef) : null;

  return <div ref={rootRef} className={classNames(classes.root, {[classes.modal]: isModal, [classes.filtersClosed]: !search.filterPanel.open})}>
    <div className={classes.layout}>
      <SearchPageFilters search={search} className={classes.sidebar} />
      <div className={classes.results} {...search.navigation.handlers}>
        <div className={classes.topBar}>
          <form className={classes.searchBoxRow} role="search" onSubmit={(event) => {
            event.preventDefault();
            if (window.matchMedia('(pointer: coarse)').matches) inputRef.current?.blur();
          }}>
            <div className={classes.searchInputArea}>
              <ForumIcon icon="Search" className={classes.searchIcon} />
              <SearchQueryInput
                ref={inputRef}
                type="search"
                className={classes.input}
                aria-label="Search"
                placeholder="Search"
                autoComplete="off"
                autoFocus={autoFocus}
                value={state.query}
                onChange={(query) => setState(previous => ({...previous, query}))}
              />
              {!!state.filters.authorIds.length && <div className={classes.authorPills} role="group" aria-label="Selected authors">
                {state.filters.authorIds.map(userId => <SingleUsersItem variant="search" key={userId} userId={userId} removeItem={search.removeAuthor} />)}
              </div>}
            </div>
            {searchBoxEnd}
          </form>
          <div className={classes.kindsRow}>
            <SearchKindBar
              className={classes.kinds}
              enabled={state.kinds}
              onClear={() => setState(previous => ({...previous, kinds: []}))}
              onToggle={(type) => setState(previous => ({...previous, kinds: toggleSearchKind(previous.kinds, type)}))}
            />
            {isDesktop && !isModal && <SearchFiltersButton panel={search.filterPanel} />}
          </div>
          {!isDesktop && <SearchFilterTab panel={search.filterPanel} presentation="page" />}
        </div>
        <div ref={hitsRef} className={classes.hits}>
          <SearchPageResults search={search} compact={isModal} scrollRoot={scrollRoot} />
        </div>
      </div>
    </div>
  </div>;
}
