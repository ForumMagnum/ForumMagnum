import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject, type SyntheticEvent } from 'react';

interface SearchPageNavigationOptions {
  inputRef: RefObject<HTMLInputElement | null>,
  resultsRef: RefObject<HTMLDivElement | null>,
  searchKey: string,
  hitKeys: string[],
  loadMore: () => void,
  query: string,
  enterOpensResult: boolean,
}

function resultRow(area: HTMLDivElement | null, key: string | null): HTMLElement | null {
  if (!area || key === null) return null;
  return area.querySelector<HTMLElement>(`[data-search-key="${CSS.escape(key)}"]`);
}

function resultLink(area: HTMLDivElement | null, key: string | null): HTMLAnchorElement | null {
  return resultRow(area, key)?.querySelector<HTMLAnchorElement>('a[href]') ?? null;
}

function resultKeyFromTarget(area: HTMLDivElement | null, target: EventTarget | null): string | null {
  const row = target instanceof Element ? target.closest<HTMLElement>('[data-search-key]') : null;
  return row && area?.contains(row) && row.querySelector('a[href]') ? row.dataset.searchKey ?? null : null;
}

/** Text fields other than the search box keep ↑/↓ for their own caret and suggestions. */
export function keepsArrowKeys(target: EventTarget | null, input: HTMLInputElement | null): boolean {
  if (!(target instanceof HTMLElement) || target === input) return false;
  return target.isContentEditable || target.matches('input, textarea, select');
}

export interface SearchPageNavigation {
  handlers: {
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void,
    onPointerMove: (event: PointerEvent) => void,
    onFocus: (event: SyntheticEvent) => void,
  },
  selectedKey: string | null,
  move: (step: 1 | -1) => void,
}

/**
 * One highlighted result, as in Links: ↑/↓ step from it, a real mouse move
 * takes it, and Enter in the search box opens it. ↑/↓ bring keyboard focus
 * back to the search box, so no focus ring sits on a chip or a result while
 * the highlight moves; a result that has focus otherwise follows the highlight.
 */
export function useSearchPageNavigation({inputRef, resultsRef, searchKey, hitKeys, loadMore, query, enterOpensResult}: SearchPageNavigationOptions): SearchPageNavigation {
  const [chosen, setChosen] = useState<{searchKey: string, key: string, byKeys: boolean} | null>(null);
  const chosenNow = chosen && chosen.searchKey === searchKey && hitKeys.includes(chosen.key) ? chosen : null;
  const selectedKey = chosenNow ? chosenNow.key : hitKeys[0] ?? null;
  const select = (key: string, byKeys: boolean) => setChosen({searchKey, key, byKeys});
  const lastPointer = useRef<{x: number, y: number} | null>(null);

  useEffect(() => {
    const area = resultsRef.current;
    const focused = document.activeElement;
    if (!area || !focused || !area.contains(focused) || selectedKey === null) return;
    if (focused.closest<HTMLElement>('[data-search-key]')?.dataset.searchKey === selectedKey) return;
    resultLink(area, selectedKey)?.focus({preventScroll: true});
  }, [selectedKey, resultsRef]);

  const move = (step: 1 | -1) => {
    if (!hitKeys.length) return;
    const index = selectedKey === null ? -1 : hitKeys.indexOf(selectedKey);
    const nextIndex = Math.max(0, Math.min(hitKeys.length - 1, index + step));
    const nextKey = hitKeys[nextIndex];
    select(nextKey, true);
    inputRef.current?.focus({preventScroll: true});
    resultRow(resultsRef.current, nextKey)?.scrollIntoView({block: 'nearest'});
    if (nextIndex === hitKeys.length - 1) loadMore();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const input = inputRef.current;
    if (event.key === 'Enter' && event.target === input) {
      const resultsMatchInput = input?.value === query;
      const opens = enterOpensResult || !!chosenNow?.byKeys;
      const link = opens && resultsMatchInput ? resultLink(resultsRef.current, selectedKey) : null;
      if (link) {
        event.preventDefault();
        event.stopPropagation();
        link.click();
      }
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    if (keepsArrowKeys(event.target, input)) return;
    event.preventDefault();
    move(event.key === 'ArrowDown' ? 1 : -1);
  };

  // A pointermove at the last position is the browser re-hovering after a
  // scroll, which must not take the highlight back from an ↑/↓ walk.
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const last = lastPointer.current;
    lastPointer.current = {x: event.clientX, y: event.clientY};
    if (last?.x === event.clientX && last?.y === event.clientY) return;
    const key = resultKeyFromTarget(resultsRef.current, event.target);
    if (key !== null && key !== selectedKey) select(key, false);
  };

  const onFocus = (event: SyntheticEvent) => {
    const key = resultKeyFromTarget(resultsRef.current, event.target);
    if (key !== null && key !== selectedKey) select(key, false);
  };

  return {handlers: {onKeyDown, onPointerMove, onFocus}, selectedKey, move};
}
