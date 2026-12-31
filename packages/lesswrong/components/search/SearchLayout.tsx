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
import SearchKindBar, { toggleSearchKind } from './SearchKindBar';
import SearchKindMenu from './SearchKindMenu';
import SearchPageFilters, { SEARCH_FILTER_PANEL_TRANSITION_CLASSES, searchFilterPanelDurationMs, summarizeSearchFilters } from './SearchPageFilters';
import { SearchAuthorPill, SearchFilterPills, SearchWikitagPill } from './SearchFilterPills';
import type { Search, SearchFilterPanelState } from './useSearch';

// Also in the grid's columns below, and in the widths in SearchModal
const modalSidebarWidth = 340;
const modalSidebarDuration = `${searchFilterPanelDurationMs}ms`;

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
      '&': narrowSidebarFold,
      // The gap below the panel is a transparent border inside it, so it folds away with it.
      '& > *': {
        padding: "4px 0 8px",
        borderBottom: "8px solid transparent",
        backgroundColor: theme.palette.background.paper,
        backgroundClip: "padding-box",
      },
    },
  },
  sidebarInModal: {
    // While the sidebar's column grows or shrinks, its rows keep their full
    // width and get clipped, instead of being laid out again at every width.
    // On close they stay visible until the column has shrunk.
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
    [breakpoints.up('md')]: {
      '& > *': {minWidth: modalSidebarWidth - 16},
    },
    [breakpoints.down('sm')]: {
      // Not a scroller of its own, so the wheel over the filters scrolls them away with the hits.
      maxHeight: 'none',
      marginTop: 0,
      padding: 0,
      overflow: 'visible',
      '& > *': {padding: '0 0 4px'},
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

const ROOT_CLASSES = "mx-auto -mt-[50px] mb-auto box-border w-full px-6 pb-16 max-md:-mt-2.5 max-md:px-2 max-md:pb-10";
const MODAL_ROOT_CLASSES = "flex h-full flex-col overflow-y-auto overscroll-contain [--header-height:0px] max-md:overflow-y-hidden max-md:pr-[max(8px,env(safe-area-inset-right))] max-md:pl-[max(8px,env(safe-area-inset-left))]";
const MODAL_SCROLLBAR_CLASSES = "[&::-webkit-scrollbar]:w-3 [&::-webkit-scrollbar-thumb]:rounded-[6px] [&::-webkit-scrollbar-thumb]:border-2 [&::-webkit-scrollbar-thumb]:border-transparent [&::-webkit-scrollbar-thumb]:bg-grey-alpha/45 [&::-webkit-scrollbar-thumb]:bg-clip-padding [&::-webkit-scrollbar-track]:mb-1.5";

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

function SearchFiltersButton({panel, active, className}: {panel: SearchFilterPanelState, active: boolean, className?: string}) {
  return (
    <button type="button" className={classNames(
      "group/filters-button inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-none border-none bg-transparent px-3 py-0.5 type-body2 text-[14px] font-medium whitespace-nowrap text-tab-inactive transition-[color] duration-200 hover:text-tab-inactive-hover focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-grey-500 aria-expanded:text-normal motion-reduce:transition-none",
      className,
    )} aria-expanded={panel.open} aria-controls={panel.id}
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

  const topBar = <div className={classNames(
    "z-10 box-border",
    isModal
      ? "bg-paper pt-2 pr-3 pb-1 max-md:pr-0 max-md:pb-2"
      : "sticky top-[calc(var(--header-pinned,0)_*_var(--header-height))] bg-[color:var(--page-background,var(--lw-background-color-default))] pt-4 pb-3 transition-[top] duration-200 ease-in-out motion-reduce:transition-none max-md:tw-static max-md:pb-2 max-md:[grid-area:controls]",
  )}>
    <form className={classNames(
      "relative flex w-full items-center",
      isModal ? "mb-1 gap-2 max-md:mb-2 max-md:gap-1" : "mb-2.5 gap-3 max-md:mb-2",
      !!searchBoxEnd && "pr-16 max-md:pr-[60px]",
    )} role="search" onSubmit={(event) => {
      event.preventDefault();
      if (window.matchMedia('(pointer: coarse)').matches) inputRef.current?.blur();
    }}>
      <div className={classNames(
        "box-border flex min-h-11 min-w-0 flex-1 flex-wrap items-center gap-y-1 bg-paper py-0.5",
        isModal ? "gap-x-1.5 px-2.5" : "gap-x-2.5 px-3.5",
      )}>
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
      {isDesktop && isModal && <SearchFiltersButton
        panel={search.filterPanel}
        active={hasPanelFilters}
        // Author pills wrap the field onto more lines; the button beside it stays level with its first line.
        className="mt-1.5 self-start"
      />}
      {searchBoxEnd && <div className="absolute top-0 right-0 flex h-11 w-14 items-center justify-center">{searchBoxEnd}</div>}
    </form>
    <div className="flex items-center gap-2">
      {/* When there isn't room for all of the kind chips, they fold into one menu button. On the page
          and in the narrow modal, that's below (searchKinds.length + 1) * (96 + 8) - 8 = 616px,
          and in the wide modal below (searchKinds.length + 1) * (88 + 4) - 4 = 548px. */}
      <div className="@container min-w-0 flex-auto">
        <SearchKindBar className={isModal
          ? "py-0.5 max-md:@max-[616px]:hidden md:gap-1 md:@max-[548px]:hidden [&>button]:min-w-0 max-md:[&>button]:flex-[0_1_96px] md:[&>button]:max-w-40 md:[&>button]:flex-1 md:[&>button]:px-1.5 md:[&>button]:py-1"
          // Just above the fold width the chips give up a few pixels rather than scroll.
          : "my-1 gap-2 p-1 max-md:my-0 @max-[616px]:hidden [&>button]:min-w-min [&>button]:flex-[0_1_96px]"
        } enabled={state.kinds} onClear={clearKinds} onToggle={toggleKind} />
        <SearchKindMenu className={classNames(
          "my-1 max-md:my-0",
          isModal ? "max-md:@min-[616px]:hidden md:@min-[548px]:hidden" : "@min-[616px]:hidden",
        )} enabled={state.kinds} onClear={clearKinds} onToggle={toggleKind} />
      </div>
      {!(isDesktop && isModal) && <SearchFiltersButton panel={search.filterPanel} active={hasPanelFilters} />}
    </div>
  </div>;
  const filters = <SearchPageFilters search={search} className={classNames(classes.sidebar, isModal && classes.sidebarInModal)}
    onWheel={isDesktop ? (event) => forwardWheelToResults(event, isModal ? hitsRef.current : window) : undefined} />;
  const hits = <div ref={hitsRef} className={classNames(
    "max-md:contents",
    // Only the hits scroll, so the search bar stays put above them. The scrollbar's room is
    // kept when the hits fit, so they don't widen when it goes away.
    isModal && "min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3 [scrollbar-gutter:stable]",
    isModal && MODAL_SCROLLBAR_CLASSES,
  )}>
    <SearchPageResults search={search} compact={isModal} scrollRoot={scrollRoot} />
  </div>;

  if (isNarrowModal) {
    return <div className={classNames(MODAL_ROOT_CLASSES, MODAL_SCROLLBAR_CLASSES)}>
      <div {...search.navigation.handlers}>{topBar}</div>
      <div
        ref={narrowScrollRef}
        // Below md the filters open above the hits as a section that scrolls away with them; only the bar stays put.
        className={classNames(MODAL_SCROLLBAR_CLASSES, "min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(16px,env(safe-area-inset-bottom))]")}
      >
        {filters}
        <div {...search.navigation.handlers}>{hits}</div>
      </div>
    </div>;
  }

  const columns = <>
    {filters}
    <div className={classNames(
      "min-w-0 [grid-area:results]",
      isModal ? "flex min-h-0 flex-col" : "max-md:contents",
    )} {...search.navigation.handlers}>
      {topBar}
      {hits}
    </div>
  </>;

  if (isModal) {
    return <div className={classNames(MODAL_ROOT_CLASSES, MODAL_SCROLLBAR_CLASSES)}>
      <div className={classNames(
        "grid min-h-[200px] flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden pl-3 transition-[grid-template-columns,column-gap] [grid-template-areas:'sidebar_results']",
        SEARCH_FILTER_PANEL_TRANSITION_CLASSES,
        search.filterPanel.open ? "grid-cols-[340px_minmax(0,1fr)] gap-x-1" : "grid-cols-[0px_minmax(0,1fr)] gap-x-0",
      )}>{columns}</div>
    </div>;
  }

  return <div className={ROOT_CLASSES}>
    <div className={classNames(
      "grid items-start gap-6 max-[1400px]:justify-center max-md:auto-rows-[max-content] max-md:grid-cols-[minmax(0,1fr)] max-md:content-start max-md:gap-0 max-md:[grid-template-areas:'controls'_'sidebar'_'hits']",
      search.filterPanel.open
        ? "grid-cols-[minmax(340px,1fr)_minmax(0,760px)_minmax(0,1fr)] [grid-template-areas:'sidebar_results_.'] max-[1400px]:grid-cols-[340px_minmax(0,760px)] max-[1400px]:[grid-template-areas:'sidebar_results']"
        : "grid-cols-[minmax(0,760px)] justify-center [grid-template-areas:'results']",
    )}>{columns}</div>
  </div>;
}
