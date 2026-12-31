import React, { useRef, useState } from 'react';
import { getBrowserLocalStorage, safeStorageGetItem, safeStorageRemoveItem, safeStorageSetItem } from '@/components/editor/localStorageHandlers';

export const MIN_PANEL_WIDTH = 150;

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
    <div className="relative z-2 w-0 flex-[0_0_0] max-md:hidden">
      <div
        className="absolute inset-y-0 -left-[5px] w-[9px] cursor-col-resize touch-none after:absolute after:inset-y-0 after:left-[3px] after:w-[3px] hover:after:bg-grey-alpha/20 active:after:bg-primary-main"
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
