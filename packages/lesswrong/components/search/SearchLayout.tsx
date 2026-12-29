"use client";
import React, { useRef } from 'react';
import classNames from 'classnames';
import AdjustmentsHorizontalIcon from '@heroicons/react/20/solid/AdjustmentsHorizontalIcon';
import { isSearchEnabled, SearchIndexCollectionName } from '@/lib/search/searchUtil';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';
import { HEADER_PINNED_PROPERTY } from '@/components/layout/Header';
import { useIsAboveBreakpoint } from '@/components/hooks/useScreenWidth';
import SearchPageResults from './SearchPageResults';
import SearchQueryInput from './SearchQueryInput';
import ForumIcon from '../common/ForumIcon';
import SearchKindBar, { searchKinds, toggleSearchKind } from './SearchKindBar';
import SearchKindMenu from './SearchKindMenu';
import SearchPageFilters, { searchFilterPanelDurationMs, searchFilterPanelEasing, summarizeSearchFilters } from './SearchPageFilters';
import { SearchAuthorPill, SearchFilterPills, SearchWikitagPill } from './SearchFilterPills';
import type { Search, SearchFilterPanelState } from './useSearch';

const modalSidebarWidth = 340;
const kindChipWidth = 96;
const kindChipGap = 8;
// Below these widths the kind chips would squish, so they fold into one menu button.
const kindChipsWidth = ((searchKinds.length + 1) * (kindChipWidth + kindChipGap)) - kindChipGap;
const modalKindChipMinWidth = 88;
const modalKindChipGap = 4;
const modalKindChipsWidth = ((searchKinds.length + 1) * (modalKindChipMinWidth + modalKindChipGap)) - modalKindChipGap;
const modalColumnGap = 4;
const searchInputMinHeight = 44;
const searchBoxEndSize = 56;
const modalSidebarDuration = `${searchFilterPanelDurationMs}ms`;
export const searchFilterPanelTransition = `${modalSidebarDuration} ${searchFilterPanelEasing}`;
export const searchFilterPanelWidth = modalSidebarWidth + modalColumnGap;

// Below md the filters open above the hits, and SearchPageFilters animates
// their height. A closed panel is laid out at height 0, so it can be measured,
// and stays visible until it has folded away.
const narrowSidebarFold = {
  padding: 0,
  transition: 'visibility 0s',
  '&[hidden]': {
    display: 'block',
    height: 0,
    overflow: 'hidden',
    visibility: 'hidden',
    transition: `visibility 0s ${modalSidebarDuration}`,
  },
  '@media (prefers-reduced-motion: reduce)': {'&[hidden]': {transition: 'none'}},
};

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
    '&::-webkit-scrollbar, & $hits::-webkit-scrollbar, & $narrowScroll::-webkit-scrollbar': {
      width: 12,
    },
    '&::-webkit-scrollbar-track, & $hits::-webkit-scrollbar-track, & $narrowScroll::-webkit-scrollbar-track': {
      marginBottom: 6,
    },
    '&::-webkit-scrollbar-thumb, & $hits::-webkit-scrollbar-thumb, & $narrowScroll::-webkit-scrollbar-thumb': {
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
      '&[hidden]': {
        display: 'block', visibility: 'hidden',
        transition: `visibility 0s ${modalSidebarDuration}`,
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
    '& $withSearchBoxEnd': {paddingRight: searchBoxEndSize + 8},
    '& $topBar': {position: 'static', padding: '8px 12px 4px 0', backgroundColor: theme.palette.background.paper},
    '& $searchInputArea': {padding: '2px 10px', gap: '4px 6px'},
    '& $kinds': {margin: 0, padding: '2px 0', gap: 0},
    '& $kinds > button': {minWidth: 0},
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
      // The scrollbar's room is kept when the hits fit, so they don't widen when it goes away.
      scrollbarGutter: 'stable',
      padding: '0 0 12px 0',
      '& [data-search-key]': {scrollMarginTop: 8},
    },
    [breakpoints.up('md')]: {
      '& $sidebar > *': {minWidth: modalSidebarWidth - 16},
      '& $kinds': {gap: modalKindChipGap},
      '& $kinds > button': {flex: '1 1 0', justifyContent: 'center', maxWidth: 160, padding: '4px 6px'},
      '& $kindsArea': {
        [`@container (width >= ${modalKindChipsWidth}px)`]: {'& $kinds': {display: 'flex'}, '& $kindMenu': {display: 'none'}},
      },
    },
    [breakpoints.down('sm')]: {
      margin: 0,
      overflowY: 'hidden',
      padding: '0 max(8px, env(safe-area-inset-right)) 0 max(8px, env(safe-area-inset-left))',
      '& $topBar': {padding: '8px 0'},
      // Not a scroller of its own, so the wheel over the filters scrolls them away with the hits.
      '& $sidebar': {maxHeight: 'none', marginTop: 0, overflow: 'visible', '& > *': {padding: '0 0 4px'}},
      '& $hits': {flex: 'none', overflow: 'visible', padding: 0},
      '& $searchBoxRow': {gap: 4, marginBottom: 8},
      '& $withSearchBoxEnd': {paddingRight: searchBoxEndSize + 4},
    },
  },
  // Below md the filters open above the hits as a section that scrolls away with them; only the bar stays put.
  narrowScroll: {
    flex: 1,
    minHeight: 0,
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
    '& [data-search-key]': {scrollMarginTop: 8},
  },
  filtersButton: {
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
    borderRadius: 0,
    background: "transparent",
    color: theme.palette.tab.inactive.text,
    cursor: "pointer",
    "&:hover": {color: theme.palette.tab.inactive.hover.text},
    "&:focus-visible": {outline: `1px solid ${theme.palette.grey[500]}`, outlineOffset: -1},
    '&[aria-expanded="true"]': {color: theme.palette.text.normal},
    '&:hover $filtersActiveDot, &[aria-expanded="true"] $filtersActiveDot': {backgroundColor: theme.palette.primary.main},
    transition: "color 200ms",
    '@media (prefers-reduced-motion: reduce)': {transition: "none", '& $filtersActiveDot': {transition: "none"}},
  },
  filtersButtonIconWrap: {position: "relative", display: "inline-flex"},
  filtersButtonIcon: {width: 16, height: 16},
  filtersActiveDot: {
    position: "absolute", top: -1, right: -2,
    width: 6, height: 6, borderRadius: "50%",
    // As faint as the label until the button is hovered or open: a paler green, not
    // transparency, so the ring around it stays solid.
    backgroundColor: `color-mix(in srgb, ${theme.palette.primary.main} 60%, ${theme.palette.background.paper})`,
    boxShadow: `0 0 0 1.5px ${theme.palette.background.paper}`,
    transition: "background-color 200ms",
  },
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
      paddingBottom: 8,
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
      gap: 0,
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
    zIndex: 9,
    [breakpoints.down('sm')]: {
      position: "static",
      maxWidth: "none",
      maxHeight: "none",
      overflow: "visible",
      scrollbarGutter: "auto",
      marginTop: 0,
      backgroundColor: "transparent",
      // Repeated with $modal to override the modal's styles for the sidebar
      '&, $modal &': narrowSidebarFold,
      // The gap below the panel is a transparent border inside it, so it folds away with it.
      '& > *': {
        padding: "4px 0 8px",
        borderBottom: "8px solid transparent",
        backgroundColor: theme.palette.background.paper,
        backgroundClip: "padding-box",
      },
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
        gridTemplateAreas: '"controls" "sidebar" "hits"',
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
    position: "relative",
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
    [breakpoints.down('sm')]: {marginBottom: 8},
    // Author pills wrap the field onto more lines; the buttons beside it stay level with its first line.
    '& > $filtersButton': {alignSelf: "flex-start", marginTop: (searchInputMinHeight - 32) / 2},
  },
  withSearchBoxEnd: {paddingRight: searchBoxEndSize + 12},
  searchBoxEnd: {
    position: "absolute",
    top: 0,
    right: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: searchBoxEndSize,
    height: searchInputMinHeight,
  },
  searchInputArea: {
    minWidth: 0,
    flex: 1,
    display: "flex",
    alignItems: "center",
    minHeight: searchInputMinHeight,
    flexWrap: "wrap",
    gap: "4px 10px",
    padding: "2px 14px",
    boxSizing: "border-box",
    backgroundColor: theme.palette.background.paper,
  },
  searchIcon: {
    fontSize: 20,
    flexShrink: 0,
    color: theme.palette.text.dim,
  },
  input: {
    minWidth: 0,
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
  kindsRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  kindsArea: {
    flex: "1 1 auto",
    minWidth: 0,
    containerType: "inline-size",
    [`@container (width < ${kindChipsWidth}px)`]: {'& $kinds': {display: "none"}},
    [`@container (width >= ${kindChipsWidth}px)`]: {'& $kindMenu': {display: "none"}},
  },
  kinds: {
    marginTop: 4,
    marginBottom: 4,
    [breakpoints.down('sm')]: {margin: 0},
    justifyContent: "flex-start",
    gap: kindChipGap,
    // Just above the fold width the chips give up a few pixels rather than scroll.
    '& > button': {flex: `0 1 ${kindChipWidth}px`, minWidth: 'min-content'},
  },
  kindMenu: {margin: "4px 0", [breakpoints.down('sm')]: {margin: 0}},
}));

function canScrollFurther(from: Element, panel: Element, deltaY: number): boolean {
  for (let element: Element | null = from; element; element = element.parentElement) {
    const room = deltaY > 0 ? element.scrollHeight - element.clientHeight - element.scrollTop > 1 : element.scrollTop > 0;
    if (room && /auto|scroll/.test(getComputedStyle(element).overflowY)) return true;
    if (element === panel) return false;
  }
  return false;
}

// The filter column beside the results scrolls on its own and keeps the wheel
// from chaining; once it can't scroll further, the wheel scrolls the results.
function forwardWheelToResults(event: React.WheelEvent<HTMLElement>, results: HTMLElement | Window | null) {
  if (!results || !event.deltaY || canScrollFurther(event.target as Element, event.currentTarget, event.deltaY)) return;
  const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
    : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? event.currentTarget.clientHeight : 1;
  results.scrollBy({top: event.deltaY * unit});
}

function SearchFiltersButton({panel, active}: {panel: SearchFilterPanelState, active: boolean}) {
  const classes = useStyles(styles);
  return (
    <button type="button" className={classNames("type-body2", classes.filtersButton)} aria-expanded={panel.open} aria-controls={panel.id}
      aria-label={active ? "Filters, some set" : undefined} onClick={panel.toggleOpen}>
      <span className={classes.filtersButtonIconWrap}>
        <AdjustmentsHorizontalIcon aria-hidden="true" className={classes.filtersButtonIcon} />
        {active && <span aria-hidden="true" className={classes.filtersActiveDot} />}
      </span>
      <span>Filters</span>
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
  const narrowScrollRef = useRef<HTMLDivElement>(null);
  const hitsRef = useRef<HTMLDivElement>(null);
  const {state, setState, inputRef} = search;

  if (!isSearchEnabled()) {
    return <div className={classes.root}>
      Search is disabled (ElasticSearch not configured on server)
    </div>;
  }

  const isNarrowModal = isModal && !isDesktop;
  const scrollRoot = isModal ? (isDesktop ? hitsRef : narrowScrollRef) : null;
  const {hasPanelFilters} = summarizeSearchFilters(state);
  const clearKinds = () => setState(previous => ({...previous, kinds: []}));
  const toggleKind = (type: SearchIndexCollectionName) => setState(previous => ({...previous, kinds: toggleSearchKind(previous.kinds, type)}));

  const topBar = <div className={classes.topBar}>
    <form className={classNames(classes.searchBoxRow, {[classes.withSearchBoxEnd]: !!searchBoxEnd})} role="search" onSubmit={(event) => {
      event.preventDefault();
      if (window.matchMedia('(pointer: coarse)').matches) inputRef.current?.blur();
    }}>
      <div className={classes.searchInputArea}>
        <ForumIcon icon="Search" className={classes.searchIcon} />
        <SearchQueryInput
          ref={inputRef}
          type="search"
          className={classNames("type-body2", classes.input)}
          aria-label="Search"
          placeholder="Search"
          autoComplete="off"
          autoFocus={autoFocus}
          value={state.query}
          onChange={(query) => setState(previous => ({...previous, query}))}
        />
        {!!(state.filters.authorIds.length || state.filters.tagIds.length) && <SearchFilterPills label="Selected authors and wikitags">
          {state.filters.authorIds.map(userId => <SearchAuthorPill key={userId} userId={userId} onRemove={search.removeAuthor} />)}
          {state.filters.tagIds.map(tagId => <SearchWikitagPill key={tagId} tagId={tagId} onRemove={search.removeTag} />)}
        </SearchFilterPills>}
      </div>
      {isDesktop && isModal && <SearchFiltersButton panel={search.filterPanel} active={hasPanelFilters} />}
      {searchBoxEnd && <div className={classes.searchBoxEnd}>{searchBoxEnd}</div>}
    </form>
    <div className={classes.kindsRow}>
      <div className={classes.kindsArea}>
        <SearchKindBar className={classes.kinds} enabled={state.kinds} onClear={clearKinds} onToggle={toggleKind} />
        <SearchKindMenu className={classes.kindMenu} enabled={state.kinds} onClear={clearKinds} onToggle={toggleKind} />
      </div>
      {!(isDesktop && isModal) && <SearchFiltersButton panel={search.filterPanel} active={hasPanelFilters} />}
    </div>
  </div>;
  const filters = <SearchPageFilters search={search} className={classes.sidebar}
    onWheel={isDesktop ? (event) => forwardWheelToResults(event, isModal ? hitsRef.current : window) : undefined} />;
  const hits = <div ref={hitsRef} className={classes.hits}>
    <SearchPageResults search={search} compact={isModal} scrollRoot={scrollRoot} />
  </div>;

  if (isNarrowModal) {
    return <div className={classNames(classes.root, classes.modal)}>
      <div {...search.navigation.handlers}>{topBar}</div>
      <div ref={narrowScrollRef} className={classes.narrowScroll}>
        {filters}
        <div {...search.navigation.handlers}>{hits}</div>
      </div>
    </div>;
  }

  return <div className={classNames(classes.root, {[classes.modal]: isModal, [classes.filtersClosed]: !search.filterPanel.open})}>
    <div className={classes.layout}>
      {filters}
      <div className={classes.results} {...search.navigation.handlers}>
        {topBar}
        {hits}
      </div>
    </div>
  </div>;
}
