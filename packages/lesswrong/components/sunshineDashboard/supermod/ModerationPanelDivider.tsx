import React, { useCallback, useRef, useState } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { getBrowserLocalStorage, safeStorageGetItem, safeStorageRemoveItem, safeStorageSetItem } from '@/components/editor/localStorageHandlers';
import { breakpoints } from '@/lib/breakpoints';

const MIN_PANEL_WIDTH = 150;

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
      background: 'transparent',
    },
    '&:hover:after': {
      background: theme.palette.greyAlpha(0.2),
    },
  },
  dragging: {
    '&:after, &:hover:after': {
      background: theme.palette.primary.main,
    },
  },
}));

export interface PersistedPanelWidth {
  width: number | null;
  setWidth: (width: number) => void;
  saveWidth: (width: number) => void;
  resetWidth: () => void;
}

interface DragState {
  startX: number;
  startWidth: number;
  maxWidth: number;
  latestWidth: number;
}

function readStoredWidth(storageKey: string): number | null {
  const parsed = parseInt(safeStorageGetItem(getBrowserLocalStorage(), storageKey) ?? '', 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export function usePersistedPanelWidth(storageKey: string): PersistedPanelWidth {
  const [width, setWidth] = useState(() => readStoredWidth(storageKey));

  const saveWidth = useCallback((newWidth: number) => {
    setWidth(newWidth);
    safeStorageSetItem(getBrowserLocalStorage(), storageKey, String(newWidth));
  }, [storageKey]);

  const resetWidth = useCallback(() => {
    setWidth(null);
    safeStorageRemoveItem(getBrowserLocalStorage(), storageKey);
  }, [storageKey]);

  return { width, setWidth, saveWidth, resetWidth };
}

export function getPanelWidthStyle(variableName: `--${string}`, width: number | null): React.CSSProperties {
  return width === null ? {} : { [variableName]: `${width}px` };
}

function getAdjacentPanels(divider: Element, resizes: 'previous' | 'next') {
  const previous = divider.previousElementSibling;
  const next = divider.nextElementSibling;
  if (!previous || !next) {
    throw new Error('ModerationPanelDivider must sit between two panels');
  }
  return resizes === 'previous'
    ? { panel: previous, neighbor: next }
    : { panel: next, neighbor: previous };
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
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const divider = e.currentTarget.parentElement;
    if (!divider) {
      throw new Error('ModerationPanelDivider handle is not mounted');
    }
    const { panel, neighbor } = getAdjacentPanels(divider, resizes);
    const startWidth = panel.getBoundingClientRect().width;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startWidth,
      maxWidth: startWidth + neighbor.getBoundingClientRect().width - MIN_PANEL_WIDTH,
      latestWidth: startWidth,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    drag.latestWidth = getDraggedWidth(drag, e.clientX, resizes);
    panelWidth.setWidth(drag.latestWidth);
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setDragging(false);
    if (drag.latestWidth !== drag.startWidth) {
      panelWidth.saveWidth(drag.latestWidth);
    }
  };

  return (
    <div className={classes.root}>
      <div
        className={classNames(classes.handle, { [classes.dragging]: dragging })}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={panelWidth.resetWidth}
        role="separator"
        aria-orientation="vertical"
        title="Drag to resize, double-click to reset"
      />
    </div>
  );
};

export default ModerationPanelDivider;
