"use client";

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames';

const MAX_ROWS = 10;
const MAX_COLS = 10;

interface TableDimensionSelectorProps {
  isOpen: boolean;
  anchorRect: DOMRect | null;
  onSelect: (rows: number, cols: number) => void;
  onCancel: () => void;
}

function TableDimensionSelector({
  isOpen,
  anchorRect,
  onSelect,
  onCancel,
}: TableDimensionSelectorProps): React.ReactElement | null {
  const [hoveredRow, setHoveredRow] = useState(0);
  const [hoveredCol, setHoveredCol] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  // Reset hover state when panel opens
  useEffect(() => {
    if (isOpen) {
      setHoveredRow(0);
      setHoveredCol(0);
    }
  }, [isOpen]);

  // Close on escape
  useEffect(() => {
    if (!isOpen) return;
    
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    }
    
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  const handleMouseEnter = useCallback((row: number, col: number) => {
    setHoveredRow(row);
    setHoveredCol(col);
  }, []);

  const handleClick = useCallback((row: number, col: number) => {
    onSelect(row + 1, col + 1);
  }, [onSelect]);

  const handleOverlayClick = useCallback((e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onCancel();
    }
  }, [onCancel]);

  if (!isOpen || !anchorRect) {
    return null;
  }

  // Calculate position - below the button
  const panelStyle: React.CSSProperties = {
    left: anchorRect.left,
    top: anchorRect.bottom + 4,
  };

  // Adjust if panel would go off-screen
  if (typeof window !== 'undefined') {
    const panelWidth = (MAX_COLS * 20) + 24;
    const panelHeight = (MAX_ROWS * 20) + 44;
    
    if (anchorRect.left + panelWidth > window.innerWidth) {
      panelStyle.left = window.innerWidth - panelWidth - 8;
    }
    if (anchorRect.bottom + panelHeight > window.innerHeight) {
      // Position above instead
      panelStyle.top = anchorRect.top - panelHeight - 4;
    }
  }

  // Create the grid cells
  const cells: React.ReactElement[] = [];
  for (let row = 0; row < MAX_ROWS; row++) {
    for (let col = 0; col < MAX_COLS; col++) {
      const isHighlighted = row <= hoveredRow && col <= hoveredCol;
      cells.push(
        <div
          key={`${row}-${col}`}
          className={classNames(
            "size-[18px] rounded-[2px] border transition-[background-color,border-color] duration-100",
            isHighlighted ? "border-primary-main bg-primary-light" : "border-grey-alpha/30 bg-panel-default",
          )}
          onMouseEnter={() => handleMouseEnter(row, col)}
          onClick={() => handleClick(row, col)}
        />
      );
    }
  }

  const dimensionText = hoveredRow >= 0 && hoveredCol >= 0
    ? `${hoveredRow + 1} × ${hoveredCol + 1}`
    : 'Select size';

  return createPortal(
    <div className="fixed inset-0 z-1000" onClick={handleOverlayClick}>
      <div
        ref={panelRef}
        className="fixed z-1001 rounded-[4px] border border-grey-alpha/20 bg-panel-default p-3 shadow-[0_4px_12px_--alpha(var(--lw-color-grey-alpha)/20%)]"
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
      >
        <div 
          className="grid cursor-pointer gap-0.5"
          style={{ gridTemplateColumns: `repeat(${MAX_COLS}, 18px)` }}
          onMouseLeave={() => {
            setHoveredRow(-1);
            setHoveredCol(-1);
          }}
        >
          {cells}
        </div>
        <div className="mt-2 text-center text-[12px] font-medium text-dim">
          {dimensionText}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default TableDimensionSelector;
