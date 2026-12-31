import React, { ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import classNames from 'classnames';

const SCROLL_INDICATOR_CLASSES = classNames(
  "absolute top-1/2 -mt-7 cursor-pointer",
  // Scroll arrows use the CSS Triangle hack - see
  // https://css-tricks.com/snippets/css/css-triangle/ for a full explanation
  "border-t-[20px] border-b-[20px] border-t-transparent border-b-transparent",
);

export const HorizScrollBlock = ({children, className, contentsClassName}: {
  children: ReactNode
  className?: string,
  contentsClassName?: string,
}) => {
  const scrollableContentsRef = useRef<HTMLDivElement>(null);
  const [isScrolledAllTheWayLeft, setIsScrolledAllTheWayLeft] = useState(true);
  const [isScrolledAllTheWayRight, setIsScrolledAllTheWayRight] = useState(false);
  
  const updateScrollBounds = useCallback(() => {
    if (scrollableContentsRef.current) {
      const scrollLeft = scrollableContentsRef.current.scrollLeft;
      setIsScrolledAllTheWayLeft((scrollLeft===0));
      const scrollRight = (scrollableContentsRef.current.scrollWidth - scrollableContentsRef.current.clientWidth) - scrollLeft;
      setIsScrolledAllTheWayRight(scrollRight < 1.0);
    }
  }, []);
  
  useLayoutEffect(() => {
    const scrollableContents = scrollableContentsRef.current;
    if (!scrollableContents) return;
    updateScrollBounds();

    // The scroll bounds change if the block is resized, or if its contents
    // change (eg an equation being edited in the editor)
    const mutationObserver = new MutationObserver(updateScrollBounds);
    mutationObserver.observe(scrollableContents, { childList: true, subtree: true, characterData: true });
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateScrollBounds) : null;
    resizeObserver?.observe(scrollableContents);
    return () => {
      mutationObserver.disconnect();
      resizeObserver?.disconnect();
    };
  }, [updateScrollBounds]);

  return <div className={classNames("relative block max-w-full! px-[13px]", className)}>
    <div
      className={classNames(
        SCROLL_INDICATOR_CLASSES,
        "left-0 border-r-[10px] border-r-grey-310 hover:border-r-grey-620",
        isScrolledAllTheWayLeft && "hidden!",
      )}
      onClick={_ev => {
        const block = scrollableContentsRef.current!;
        block.scrollLeft = Math.max(block.scrollLeft - block.clientWidth, 0);
      }}
    />
    <div
      className={classNames(
        "overflow-x-auto overflow-y-hidden py-[2em]!",
        // Cancel out the margin created by the block elements above and below,
        // so that we can convert them into padding and get a larger touch
        // target.
        // !important to take precedence over .mjx-chtml
        "-my-[1em]!",
        // Hide the scrollbar (on browsers that support it) because our scroll
        // indicator is better
        "scrollbar-none [&::-webkit-scrollbar]:hidden",
        contentsClassName,
      )}
      ref={scrollableContentsRef}
      onScroll={updateScrollBounds}
    >
      {children}
    </div>
    <div
      onClick={_ev => {
        const block = scrollableContentsRef.current!;
        block.scrollLeft = Math.min(
          block.scrollLeft + block.clientWidth,
          block.scrollWidth - block.clientWidth
        );
      }}
      className={classNames(
        SCROLL_INDICATOR_CLASSES,
        "right-0 border-l-[10px] border-l-grey-310 hover:border-l-grey-620",
        isScrolledAllTheWayRight && "hidden!",
      )}
    />
  </div>
}

export const MaybeScrollableBlock = ({TagName, attribs, bodyRef, children}: {
  TagName: any
  attribs: Record<string,any>
  bodyRef: React.RefObject<HTMLDivElement|null>,
  children: React.ReactNode
}) => {
  const contentsRef = useRef<HTMLElement|null>(null);
  const [isScrollable, setIsScrollable] = useState(false);
  
  useEffect(() => {
    if (contentsRef.current && bodyRef.current) {
      if (contentsRef.current.scrollWidth > bodyRef.current.clientWidth && contentsRef.current.clientWidth > 0) {
        setIsScrollable(true);
      }
    }
  }, [bodyRef]);
  
  if (isScrollable) {
    return <HorizScrollBlock>
      <TagName {...attribs} ref={contentsRef}>
        {children}
      </TagName>
    </HorizScrollBlock>
  } else {
    return <TagName {...attribs} ref={contentsRef}>
      {children}
    </TagName>
  }
}
