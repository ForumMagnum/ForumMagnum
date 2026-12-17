import React, { useRef, useState } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { getBrowserLocalStorage, safeStorageGetItem, safeStorageRemoveItem, safeStorageSetItem } from '@/components/editor/localStorageHandlers';
import { breakpoints } from '@/lib/breakpoints';

export const MIN_PANEL_WIDTH = 150;

const styles = defineStyles('ModerationPanelDivider', (theme: ThemeType) => ({
  root: {
    position: 'relative',
    flex: '0 0 0',
    width: 0,
    zIndex: 2,
    [breakpoints.down('sm')]: {
      display: 'none',
    },
  },
  handle: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: -5,
    width: 9,
    cursor: 'col-resize',
    touchAction: 'none',
    '&:after': {
      content: '""',
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 3,
      width: 3,
    },
    '&:hover:after': {
      background: theme.palette.greyAlpha(0.2),
    },
    '&:active:after': {
      background: theme.palette.primary.main,
    },
  },
}));

interface PersistedPanelWidth {
  width: number | null;
  setWidth: (width: number) => void;
  persistWidth: (width: number | null) => void;
}

interface DragState {
  startX: number;
  startWidth: number;
  maxWidth: number;
}

export function usePersistedPanelWidth(panelName: string): PersistedPanelWidth {
  const storageKey = `supermod.panelWidth.${panelName}`;
  const [width, setWidth] = useState(() => {
    const storedWidth = parseInt(safeStorageGetItem(getBrowserLocalStorage(), storageKey) ?? '', 10);
    return Number.isNaN(storedWidth) ? null : storedWidth;
  });

  const persistWidth = (newWidth: number | null) => {
    setWidth(newWidth);
    if (newWidth === null) {
      safeStorageRemoveItem(getBrowserLocalStorage(), storageKey);
    } else {
      safeStorageSetItem(getBrowserLocalStorage(), storageKey, String(newWidth));
    }
  };

  return { width, setWidth, persistWidth };
}

export function parseStoredPanelOpen(storedValue: string | null, defaultOpen: boolean): boolean {
  if (storedValue === 'true') return true;
  if (storedValue === 'false') return false;
  return defaultOpen;
}

/** Whether a collapsible panel is open, remembered per browser like the panel widths. */
export function usePersistedPanelOpen(panelName: string, defaultOpen: boolean): [boolean, (open: boolean) => void] {
  const storageKey = `supermod.panelOpen.${panelName}`;
  const [open, setOpen] = useState(() => parseStoredPanelOpen(safeStorageGetItem(getBrowserLocalStorage(), storageKey), defaultOpen));

  const persistOpen = (newOpen: boolean) => {
    setOpen(newOpen);
    safeStorageSetItem(getBrowserLocalStorage(), storageKey, String(newOpen));
  };

  return [open, persistOpen];
}

export function getPanelWidthStyle(variableName: `--${string}`, width: number | null, toCssValue = (px: string) => px): React.CSSProperties {
  return width === null ? {} : { [variableName]: toCssValue(`${width}px`) };
}

function getDraggedWidth(drag: DragState, clientX: number, resizes: 'previous' | 'next'): number {
  const offset = clientX - drag.startX;
  const unclampedWidth = drag.startWidth + (resizes === 'previous' ? offset : -offset);
  return Math.max(MIN_PANEL_WIDTH, Math.min(drag.maxWidth, unclampedWidth));
}

const ModerationPanelDivider = ({ panelWidth, resizes }: {
  panelWidth: PersistedPanelWidth;
  resizes: 'previous' | 'next';
}) => {
  const classes = useStyles(styles);
  const dragRef = useRef<DragState | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const previous = e.currentTarget.parentElement?.previousElementSibling;
    const next = e.currentTarget.parentElement?.nextElementSibling;
    if (!previous || !next) {
      throw new Error('ModerationPanelDivider must sit between two panels');
    }
    const [panel, neighbor] = resizes === 'previous' ? [previous, next] : [next, previous];
    const startWidth = panel.getBoundingClientRect().width;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startWidth,
      maxWidth: startWidth + neighbor.getBoundingClientRect().width - MIN_PANEL_WIDTH,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      panelWidth.setWidth(getDraggedWidth(dragRef.current, e.clientX, resizes));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    const finalWidth = getDraggedWidth(drag, e.clientX, resizes);
    if (finalWidth !== drag.startWidth) {
      panelWidth.persistWidth(finalWidth);
    }
  };

  return (
    <div className={classes.root}>
      <div
        className={classes.handle}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => panelWidth.persistWidth(null)}
        role="separator"
        aria-orientation="vertical"
        title="Drag to resize, double-click to reset"
      />
    </div>
  );
};

export default ModerationPanelDivider;
