'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  RESEARCH_ICON_GROUPS,
  RESEARCH_SVG_ICON_PREFIX,
  ResearchCustomIcon,
  type ResearchIconGroup,
} from './researchIconSet';

interface ResearchIconPickerProps {
  anchor: { left: number; bottom: number };
  onSelect: (icon: string) => void;
  onClear: () => void;
  onClose: () => void;
}

const POPOVER_WIDTH = 352;
const POPOVER_MAX_HEIGHT = 490;

function filterGroups(query: string): ResearchIconGroup[] {
  const q = query.trim().toLowerCase();
  if (!q) return RESEARCH_ICON_GROUPS;
  return RESEARCH_ICON_GROUPS
    .map((group) => ({
      title: group.title,
      icons: group.icons.filter(
        (def) => def.label.toLowerCase().includes(q) || def.id.includes(q),
      ),
    }))
    .filter((group) => group.icons.length > 0);
}

export const ResearchIconPicker = ({ anchor, onSelect, onClear, onClose }: ResearchIconPickerProps) => {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    // Capture phase + preventDefault: claim this Escape so outer surfaces
    // (fullscreen chat's exit handler) don't also close on the same press.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      onClose();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (popoverRef.current && e.target instanceof Node && !popoverRef.current.contains(e.target)) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [onClose]);

  const groups = useMemo(() => filterGroups(query), [query]);

  const left = Math.min(anchor.left, (typeof window !== 'undefined' ? window.innerWidth : 1200) - POPOVER_WIDTH - 8);
  const top = typeof window !== 'undefined'
    ? Math.min(anchor.bottom + 4, window.innerHeight - POPOVER_MAX_HEIGHT - 8)
    : anchor.bottom + 4;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div ref={popoverRef} className="fixed z-1000 flex w-[352px] flex-col overflow-hidden rounded-[10px] border border-research-warm/16 bg-research-canvas font-research-sans shadow-[0_6px_24px_light-dark(rgba(68,52,36,0.16),rgba(246,238,226,0.16))]" style={{ left: Math.max(8, left), top: Math.max(8, top) }}>
      <div className="flex flex-none items-center gap-1.5 border-b border-research-warm/8 px-2 py-1.5">
        <input
          type="text"
          className="min-w-0 flex-1 rounded-[8px] border border-research-warm/14 bg-research-input-background px-2 py-1 font-research-sans text-[12.5px] leading-[1.4] text-primary outline-none placeholder:text-dim focus:border-primary-main"
          placeholder="Filter icons…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <button type="button" className="flex-none cursor-pointer rounded-[6px] border-none bg-transparent px-[7px] py-[3px] font-research-mono text-[10.5px] whitespace-nowrap text-dim hover:bg-research-warm/6 hover:text-primary" onClick={onClear}>
          Remove icon
        </button>
      </div>
      <div className="max-h-[440px] overflow-y-auto px-2.5 pt-2 pb-2.5">
        {groups.map((group, i) => (
          <React.Fragment key={group.title}>
            {i > 0 && <div className="mx-0.5 my-1.5 border-t border-research-warm/8" />}
            <div className="grid grid-cols-[repeat(12,1fr)]">
              {group.icons.map((def) => (
                <button
                  key={def.id}
                  type="button"
                  className="flex size-7 cursor-pointer items-center justify-center rounded-[6px] border-none bg-transparent p-0 text-[17px] text-primary hover:bg-research-warm/8"
                  title={def.label}
                  onClick={() => onSelect(RESEARCH_SVG_ICON_PREFIX + def.id)}
                >
                  <ResearchCustomIcon def={def} />
                </button>
              ))}
            </div>
          </React.Fragment>
        ))}
        {groups.length === 0 && <div className="px-0.5 py-3.5 text-[12px] text-dim italic">No icons match "{query}"</div>}
      </div>
    </div>,
    document.body,
  );
};
