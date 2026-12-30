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
const modalKindChipMinWidth = 88;
const modalKindChipGap = 4;
const modalKindChipsWidth = ((searchKinds.length + 1) * (modalKindChipMinWidth + modalKindChipGap)) - modalKindChipGap;
const modalColumnGap = 4;
const searchBoxEndSize = 56;
const modalSidebarDuration = `${searchFilterPanelDurationMs}ms`;
export const searchFilterPanelTransition = `${modalSidebarDuration} ${searchFilterPanelEasing}`;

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
    '&::-webkit-scrollbar, & .SearchLayout-hits::-webkit-scrollbar, & .SearchLayout-narrowScroll::-webkit-scrollbar': {
      width: 12,
    },
    '&::-webkit-scrollbar-track, & .SearchLayout-hits::-webkit-scrollbar-track, & .SearchLayout-narrowScroll::-webkit-scrollbar-track': {
      marginBottom: 6,
    },
    '&::-webkit-scrollbar-thumb, & .SearchLayout-hits::-webkit-scrollbar-thumb, & .SearchLayout-narrowScroll::-webkit-scrollbar-thumb': {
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
    '& .SearchLayout-searchBoxRow': {gap: 8, marginBottom: 4},
    '& .SearchLayout-withSearchBoxEnd': {paddingRight: searchBoxEndSize + 8},
    '& .SearchLayout-topBar': {position: 'static', padding: '8px 12px 4px 0', backgroundColor: theme.palette.background.paper},
    '& .SearchLayout-searchInputArea': {padding: '2px 10px', gap: '4px 6px'},
    '& .SearchLayout-kinds': {margin: 0, padding: '2px 0', gap: 0},
    '& .SearchLayout-kinds > button': {minWidth: 0},
    '& .SearchLayout-layout': {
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
    '& .SearchLayout-results': {display: 'flex', flexDirection: 'column', minHeight: 0},
    '& .SearchLayout-hits': {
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
      '& .SearchLayout-kinds': {gap: modalKindChipGap},
      '& .SearchLayout-kinds > button': {flex: '1 1 0', justifyContent: 'center', maxWidth: 160, padding: '4px 6px'},
      '& .SearchLayout-kindsArea': {
        [`@container (width >= ${modalKindChipsWidth}px)`]: {'& .SearchLayout-kinds': {display: 'flex'}, '& .SearchLayout-kindMenu': {display: 'none'}},
      },
    },
    [breakpoints.down('sm')]: {
      margin: 0,
      overflowY: 'hidden',
      padding: '0 max(8px, env(safe-area-inset-right)) 0 max(8px, env(safe-area-inset-left))',
      '& .SearchLayout-topBar': {padding: '8px 0'},
      // Not a scroller of its own, so the wheel over the filters scrolls them away with the hits.
      '& $sidebar': {maxHeight: 'none', marginTop: 0, overflow: 'visible', '& > *': {padding: '0 0 4px'}},
      '& .SearchLayout-hits': {flex: 'none', overflow: 'visible', padding: 0},
      '& .SearchLayout-searchBoxRow': {gap: 4, marginBottom: 8},
      '& .SearchLayout-withSearchBoxEnd': {paddingRight: searchBoxEndSize + 4},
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
    '&$modal .SearchLayout-layout': {
      gridTemplateColumns: '0px minmax(0, 1fr)',
      gridTemplateAreas: '"sidebar results"',
      columnGap: 0,
      [breakpoints.down('sm')]: {
        rowGap: 0,
        gridTemplateColumns: 'minmax(0, 1fr)',
        gridTemplateAreas: '"controls" "hits"',
      },
    },
    '& .SearchLayout-layout': {
      gridTemplateColumns: 'minmax(0, 760px)',
      gridTemplateAreas: '"results"',
      justifyContent: 'center',
      [breakpoints.down('sm')]: {
        gridTemplateColumns: 'minmax(0, 1fr)',
        gridTemplateAreas: '"controls" "sidebar" "hits"',
      },
    },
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
}));

const ROOT_CLASSES = "mx-auto -mt-[50px] mb-auto box-border w-full px-6 pt-0 pb-16 max-md:-mt-2.5 max-md:px-2 max-md:pb-10";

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
  return (
    <button type="button" className="SearchLayout-filtersButton group/filters-button inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-none border-none bg-transparent px-3 py-0.5 type-body2 text-[14px] font-medium whitespace-nowrap text-tab-inactive transition-[color] duration-200 hover:text-tab-inactive-hover focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-grey-500 aria-expanded:text-normal motion-reduce:transition-none" aria-expanded={panel.open} aria-controls={panel.id}
      aria-label={active ? "Filters, some set" : undefined} onClick={panel.toggleOpen}>
      <span className="relative inline-flex">
        <AdjustmentsHorizontalIcon aria-hidden="true" className="size-4" />
        {active && <span aria-hidden="true" className={classNames(
          "absolute -top-px -right-0.5 size-1.5 rounded-full shadow-[0_0_0_1.5px_var(--lw-background-color-paper)] transition-[background-color] duration-200 group-hover/filters-button:bg-primary-main group-aria-expanded/filters-button:bg-primary-main motion-reduce:transition-none",
          // As faint as the label until the button is hovered or open: a paler green, not
          // transparency, so the ring around it stays solid.
          "bg-[color:color-mix(in_srgb,var(--lw-color-primary-main)_60%,var(--lw-background-color-paper))]",
        )} />}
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
    return <div className={ROOT_CLASSES}>
      Search is disabled (ElasticSearch not configured on server)
    </div>;
  }

  const isNarrowModal = isModal && !isDesktop;
  const scrollRoot = isModal ? (isDesktop ? hitsRef : narrowScrollRef) : null;
  const {hasPanelFilters} = summarizeSearchFilters(state);
  const clearKinds = () => setState(previous => ({...previous, kinds: []}));
  const toggleKind = (type: SearchIndexCollectionName) => setState(previous => ({...previous, kinds: toggleSearchKind(previous.kinds, type)}));

  const topBar = <div className="SearchLayout-topBar sticky top-[calc(var(--header-pinned,0)_*_var(--header-height))] z-10 box-border bg-[color:var(--page-background,var(--lw-background-color-default))] px-0 pt-4 pb-3 transition-[top] duration-200 ease-in-out motion-reduce:transition-none max-md:tw-static max-md:pb-2 max-md:[grid-area:controls]">
    <form className={classNames(
      // Author pills wrap the field onto more lines; the buttons beside it stay level with its first line.
      "SearchLayout-searchBoxRow relative mb-2.5 flex w-full items-center gap-3 max-md:mb-2 [&>.SearchLayout-filtersButton]:mt-1.5 [&>.SearchLayout-filtersButton]:self-start",
      !!searchBoxEnd && "SearchLayout-withSearchBoxEnd pr-[68px]",
    )} role="search" onSubmit={(event) => {
      event.preventDefault();
      if (window.matchMedia('(pointer: coarse)').matches) inputRef.current?.blur();
    }}>
      <div className="SearchLayout-searchInputArea box-border flex min-h-11 min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1 bg-paper px-3.5 py-0.5">
        <ForumIcon icon="Search" className="shrink-0 text-dim [--icon-size:20px]" />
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
      {searchBoxEnd && <div className="absolute top-0 right-0 flex h-11 w-14 items-center justify-center">{searchBoxEnd}</div>}
    </form>
    <div className="flex items-center gap-2">
      <div
        // The kind chips would squish if they had less than 96px each, plus the
        // gaps between them, so below that they fold into one menu button.
        className="SearchLayout-kindsArea @container min-w-0 flex-auto @min-[616px]:[&_.SearchLayout-kindMenu]:hidden @max-[616px]:[&_.SearchLayout-kinds]:hidden"
      >
        <SearchKindBar className={classNames(
          "SearchLayout-kinds my-1 justify-start gap-2 max-md:m-0",
          // Just above the fold width the chips give up a few pixels rather than scroll.
          "[&>button]:min-w-min [&>button]:flex-[0_1_96px]",
        )} enabled={state.kinds} onClear={clearKinds} onToggle={toggleKind} />
        <SearchKindMenu className="SearchLayout-kindMenu mx-0 my-1 max-md:m-0" enabled={state.kinds} onClear={clearKinds} onToggle={toggleKind} />
      </div>
      {!(isDesktop && isModal) && <SearchFiltersButton panel={search.filterPanel} active={hasPanelFilters} />}
    </div>
  </div>;
  const filters = <SearchPageFilters search={search} className={classes.sidebar}
    onWheel={isDesktop ? (event) => forwardWheelToResults(event, isModal ? hitsRef.current : window) : undefined} />;
  const hits = <div ref={hitsRef} className="SearchLayout-hits max-md:contents">
    <SearchPageResults search={search} compact={isModal} scrollRoot={scrollRoot} />
  </div>;

  if (isNarrowModal) {
    return <div className={classNames(ROOT_CLASSES, classes.modal)}>
      <div {...search.navigation.handlers}>{topBar}</div>
      <div
        ref={narrowScrollRef}
        // Below md the filters open above the hits as a section that scrolls away with them; only the bar stays put.
        className="SearchLayout-narrowScroll min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(16px,env(safe-area-inset-bottom))]"
      >
        {filters}
        <div {...search.navigation.handlers}>{hits}</div>
      </div>
    </div>;
  }

  return <div className={classNames(
    ROOT_CLASSES,
    isModal && classes.modal,
    !search.filterPanel.open && classes.filtersClosed,
  )}>
    <div className="SearchLayout-layout grid grid-cols-[minmax(340px,1fr)_minmax(0,760px)_minmax(0,1fr)] items-start gap-6 [grid-template-areas:'sidebar_results_.'] max-[1400px]:grid-cols-[340px_minmax(0,760px)] max-[1400px]:justify-center max-[1400px]:[grid-template-areas:'sidebar_results'] max-md:auto-rows-[max-content] max-md:grid-cols-[minmax(0,1fr)] max-md:content-start max-md:gap-0 max-md:[grid-template-areas:'controls'_'sidebar'_'hits']">
      {filters}
      <div className="SearchLayout-results min-w-0 [grid-area:results] max-md:contents" {...search.navigation.handlers}>
        {topBar}
        {hits}
      </div>
    </div>
  </div>;
}
