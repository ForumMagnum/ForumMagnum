import { useState, type KeyboardEvent, type RefObject, type SyntheticEvent } from 'react';

interface SearchPageNavigationOptions {
  inputRef: RefObject<HTMLInputElement | null>,
  resultsRef: RefObject<HTMLDivElement | null>,
  searchKey: string,
  hitKeys: string[],
  loadMore: () => void,
  query: string,
  enterOpensResult: boolean,
}

function resultLink(area: HTMLDivElement | null, key: string | null): HTMLAnchorElement | null {
  if (!area || key === null) return null;
  return area.querySelector<HTMLAnchorElement>(`[data-search-key="${CSS.escape(key)}"] a[href]`);
}

function resultKeyFromTarget(area: HTMLDivElement | null, target: EventTarget | null): string | null {
  const row = target instanceof Element ? target.closest<HTMLElement>('[data-search-key]') : null;
  return row && area?.contains(row) && row.querySelector('a[href]') ? row.dataset.searchKey ?? null : null;
}

export interface SearchPageNavigation {
  handlers: {
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void,
    onMouseMove: (event: SyntheticEvent) => void,
    onFocus: (event: SyntheticEvent) => void,
  },
  selectedKey: string | null,
}

export function useSearchPageNavigation({inputRef, resultsRef, searchKey, hitKeys, loadMore, query, enterOpensResult}: SearchPageNavigationOptions): SearchPageNavigation {
  const [chosen, setChosen] = useState<{searchKey: string, key: string} | null>(null);
  const selectedKey = chosen && chosen.searchKey === searchKey && hitKeys.includes(chosen.key)
    ? chosen.key
    : hitKeys[0] ?? null;
  const select = (key: string) => setChosen({searchKey, key});

  const selectFromEvent = (event: SyntheticEvent) => {
    const key = resultKeyFromTarget(resultsRef.current, event.target);
    if (key !== null && key !== selectedKey) select(key);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const input = inputRef.current;
    if (event.key === 'Enter' && event.target === input) {
      const resultsMatchInput = input?.value === query;
      const link = enterOpensResult && resultsMatchInput ? resultLink(resultsRef.current, selectedKey) : null;
      if (link) {
        event.preventDefault();
        event.stopPropagation();
        link.click();
      }
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const focusedKey = resultKeyFromTarget(resultsRef.current, event.target);
    if (event.target !== input && focusedKey === null) return;
    event.preventDefault();
    event.stopPropagation();
    if (!hitKeys.length) return;
    const currentIndex = hitKeys.indexOf(focusedKey ?? selectedKey ?? "");
    const enteringFromInput = focusedKey === null && event.key === 'ArrowDown';
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = enteringFromInput
      ? Math.max(0, currentIndex)
      : Math.max(0, Math.min(hitKeys.length - 1, currentIndex + step));
    const nextKey = hitKeys[nextIndex];
    select(nextKey);
    const link = resultLink(resultsRef.current, nextKey);
    link?.closest('[data-search-key]')?.scrollIntoView({block: 'nearest'});
    link?.focus({preventScroll: true});
    if (nextIndex === hitKeys.length - 1) loadMore();
  };

  return {handlers: {onKeyDown, onMouseMove: selectFromEvent, onFocus: selectFromEvent}, selectedKey};
}
