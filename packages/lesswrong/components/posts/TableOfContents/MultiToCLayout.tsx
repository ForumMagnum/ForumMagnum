import classNames from 'classnames';
import React, { useEffect, useRef } from 'react';

export const HOVER_CLASSNAME = 'ToCRowHover'
export const DEFAULT_FIXED_TOC_COMMENT_COUNT_HEIGHT = 50;

export type ToCLayoutSegment = {
  toc?: React.ReactNode,
  centralColumn: React.ReactNode,
  rightColumn?: React.ReactNode,
  isCommentToC?: boolean,
};

const MultiToCLayout = ({segments, tocRowMap = [], showSplashPageHeader = false, tocContext, sharedToCFooter, embedded}: {
  segments: ToCLayoutSegment[],
  tocRowMap?: number[], // This allows you to specify which row each ToC should be in, where maybe you want a ToC to span more than one row
  showSplashPageHeader?: boolean,
  tocContext?: 'tag' | 'post',
  sharedToCFooter?: React.ReactNode,
  embedded?: boolean
}) => {
  const tocVisible = true;
  const gridTemplateAreas = segments
    .map((_segment,i) => `"... toc${tocRowMap[i] ?? i} gap1 content${i} gap2 rhs${i} ..."`)
    .join('\n');

  const gridTemplateRows = segments
    .map((_segment,i) => (i + 1) >= segments.length ? '1fr' : 'min-content')
    .join(' ');

  // Create a ref for the root element to set CSS variable
  const rootRef = useRef<HTMLDivElement>(null);

  // Set the CSS variable when the component mounts
  useEffect(() => {
    if (rootRef.current) {
      const fixedTocFooterHeight = tocContext === 'tag' ? 20 : DEFAULT_FIXED_TOC_COMMENT_COUNT_HEIGHT;
      rootRef.current.style.setProperty('--fixed-toc-footer-height', `${fixedTocFooterHeight}px`);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div className="has-[.MultiToCLayout-gap1:hover]:[&_.ToCRowHover]:opacity-100 has-[.MultiToCLayout-toc:hover]:[&_.ToCRowHover]:opacity-100 has-[.MultiToCLayout-tocFooter:hover]:[&_.ToCRowHover]:opacity-100" ref={rootRef}>
    <div className={classNames(
      "relative grid",
      // When printing, drop the grid in favor of a single column (hiding the
      // ToC and right-hand columns). Firefox handles grid items that are split
      // across pages badly: it adds many trailing blank pages, and positioned
      // descendants (eg vote buttons and reaction icons on comments) after the
      // first page break are misplaced or invisible.
      "print:block",
      embedded ? "grid-cols-[0px_0px_1fr_minmax(0,--theme(--container-column))_minmax(5px,1fr)_0px_0px]" : "grid-cols-[0px_minmax(200px,270px)_minmax(35px,0.5fr)_minmax(min-content,--theme(--container-column))_minmax(10px,30px)_50px_minmax(0px,0.5fr)] max-md:grid-cols-[0px_0px_1fr_minmax(0,--theme(--container-column))_minmax(5px,1fr)_min-content_0px] lg:grid-cols-[0px_minmax(200px,270px)_minmax(35px,0.5fr)_minmax(min-content,--theme(--container-column))_minmax(10px,30px)_min-content_minmax(0px,0.5fr)]",
    )} style={{ gridTemplateAreas, gridTemplateRows }}>
      {segments.map((segment,i) => <React.Fragment key={i}>
        {segment.toc && tocVisible && <>
          <div
            style={{ "gridArea": `toc${i}` }}
            className={classNames(
              "MultiToCLayout-toc tw-static w-auto max-md:hidden print:hidden",
              !segment.isCommentToC && (showSplashPageHeader ? "mt-[calc(-100vh_-_64px)]" : "-mt-[50px]"),
            )}
          >
            {!embedded && <div className={classNames(
              "sticky top-0 ml-px h-[calc(100vh_-_var(--fixed-toc-footer-height,50px))] max-h-[calc(100vh_-_var(--fixed-toc-footer-height,50px))] scrollbar-none overflow-y-auto pl-4 text-left text-[12px] leading-none transition-[top,height] duration-200 ease-in-out max-md:hidden [&::-webkit-scrollbar]:w-0",
              // Starts below the header while that's showing
              "[body:has(.headroom--pinned,.headroom--unfixed)_&]:top-(--header-height) [body:has(.headroom--pinned,.headroom--unfixed)_&]:h-[calc(100vh_-_var(--header-height)_-_var(--fixed-toc-footer-height,50px))]",
              // This is needed for an annoying IntersectionObserver hack to prevent the title from being hidden when scrolling up
              // And unfortunately we need !important because otherwise this style gets overriden by the ones above
              segment.isCommentToC && "-top-px!",
            )}>
              <div
                // In case the direction is rtl
                className="h-full [direction:ltr]"
              >
                {segment.toc}
              </div>
            </div>}
          </div>
        </>}
        <div className="MultiToCLayout-gap1 [grid-area:gap1] print:hidden"/>
        <div style={{ "gridArea": `content${i}` }} >
          {segment.centralColumn}
        </div>
        {segment.rightColumn && <div className="print:hidden" style={{ "gridArea": `rhs${i}` }}>
          {segment.rightColumn}
        </div>}
      </React.Fragment>)}
    </div>
    {sharedToCFooter && !embedded && <div className="MultiToCLayout-tocFooter fixed bottom-0 left-0 z-1000 h-[var(--fixed-toc-footer-height,50px)] w-60 bg-page-active-area-background pt-3 pb-5 pl-3 max-md:hidden print:hidden">
      {sharedToCFooter}
    </div>}
  </div>
}

export default MultiToCLayout;
