"use client";

import React, { useCallback, useState, useRef, useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames';
import ToggleSwitch from '../../../common/ToggleSwitch';

const TOOLBAR_BUTTON_CLASSES = "flex h-7 min-w-7 cursor-pointer items-center justify-center gap-0.5 rounded-sm border-none py-1.5 pr-1 pl-2 text-[14px] text-normal hover:bg-grey-alpha/10 disabled:cursor-not-allowed disabled:opacity-40";

type TableIconHighlight = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function TableGridIcon({
  className,
  highlightRect,
  maskRect,
}: {
  className?: string;
  highlightRect?: TableIconHighlight;
  maskRect?: TableIconHighlight;
}): React.ReactElement {
  const maskId = useId();
  const baseStrokeOpacity = 0.6;

  return (
    <svg className={className} viewBox="0 0 18 18" aria-hidden="true">
      {maskRect ? (
        <mask id={maskId} maskUnits="userSpaceOnUse">
          <rect x="0" y="0" width="18" height="18" fill="white" />
          <rect
            x={maskRect.x}
            y={maskRect.y}
            width={maskRect.width}
            height={maskRect.height}
            fill="black"
            rx="1"
            ry="1"
          />
        </mask>
      ) : null}
      <g mask={maskRect ? `url(#${maskId})` : undefined}>
        <rect
          x="1"
          y="1"
          width="16"
          height="16"
          rx="1"
          ry="1"
          stroke="currentColor"
          fill="none"
          strokeWidth="1"
          strokeOpacity={baseStrokeOpacity}
        />
        <line x1="6" y1="1" x2="6" y2="17" stroke="currentColor" strokeWidth="1" strokeOpacity={baseStrokeOpacity} />
        <line x1="12" y1="1" x2="12" y2="17" stroke="currentColor" strokeWidth="1" strokeOpacity={baseStrokeOpacity} />
        <line x1="1" y1="6" x2="17" y2="6" stroke="currentColor" strokeWidth="1" strokeOpacity={baseStrokeOpacity} />
        <line x1="1" y1="12" x2="17" y2="12" stroke="currentColor" strokeWidth="1" strokeOpacity={baseStrokeOpacity} />
      </g>
      {highlightRect ? (
        <rect
          x={highlightRect.x}
          y={highlightRect.y}
          width={highlightRect.width}
          height={highlightRect.height}
          stroke="currentColor"
          fill="none"
          strokeWidth="2"
          rx="1"
          ry="1"
        />
      ) : null}
    </svg>
  );
}

function ColumnIcon({ className }: { className?: string }): React.ReactElement {
  return <TableGridIcon className={className} highlightRect={{ x: 6, y: 1, width: 6, height: 16 }} />;
}

function RowIcon({ className }: { className?: string }): React.ReactElement {
  return <TableGridIcon className={className} highlightRect={{ x: 1, y: 6, width: 16, height: 6 }} />;
}

function MergeIcon({ className }: { className?: string }): React.ReactElement {
  const mergeRect = { x: 6, y: 6, width: 11, height: 11 };
  return <TableGridIcon className={className} highlightRect={mergeRect} maskRect={mergeRect} />;
}

export interface MergeCellCapabilities {
  canMergeUp: boolean;
  canMergeRight: boolean;
  canMergeDown: boolean;
  canMergeLeft: boolean;
  canSplitVertically: boolean;
  canSplitHorizontally: boolean;
}

export interface TableToolbarActions {
  // Column operations
  insertColumnLeft: () => void;
  insertColumnRight: () => void;
  deleteColumn: () => void;
  // Row operations
  insertRowAbove: () => void;
  insertRowBelow: () => void;
  deleteRow: () => void;
  // Merge/split operations
  mergeSelectedCells: () => void;
  mergeCellUp: () => void;
  mergeCellRight: () => void;
  mergeCellDown: () => void;
  mergeCellLeft: () => void;
  splitCellVertically: () => void;
  splitCellHorizontally: () => void;
  // Table operations
  toggleHeaderRow: () => void;
  toggleHeaderColumn: () => void;
  deleteTable: () => void;
}

interface TableToolbarPanelProps {
  isOpen: boolean;
  tableElement: HTMLTableElement | null;
  actions: TableToolbarActions;
  onClose: () => void;
  mergeCapabilities: MergeCellCapabilities;
  hasMultipleCellsSelected: boolean;
  hasHeaderRow: boolean;
  hasHeaderColumn: boolean;
}

type DropdownType = 'column' | 'row' | 'merge' | null;

interface ToolbarPosition {
  left: number;
  top: number;
  positionBelow: boolean;
}

function calculateToolbarPosition(tableElement: HTMLTableElement): ToolbarPosition {
  const rect = tableElement.getBoundingClientRect();
  const positionBelow = rect.top < 60;
  
  return {
    left: rect.left + (rect.width / 2),
    top: positionBelow ? rect.bottom + 8 : rect.top - 8,
    positionBelow,
  };
}

function DropdownItem({ icon, label, onClick, disabled, danger, children }: {
  icon?: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={classNames(
        "flex w-full cursor-pointer items-center gap-2 rounded-sm border-none bg-transparent px-3 py-2 text-left text-[13px] hover:bg-grey-alpha/10 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent",
        danger ? "text-error-main" : "text-normal",
      )}
      onClick={onClick}
      disabled={disabled}
    >
      {icon && <span className="w-4 shrink-0 text-center">{icon}</span>}
      <span className="flex-1">{label}</span>
      {children}
    </button>
  );
}

function TableToolbarPanel({
  isOpen,
  tableElement,
  actions,
  onClose,
  mergeCapabilities,
  hasMultipleCellsSelected,
  hasHeaderRow,
  hasHeaderColumn,
}: TableToolbarPanelProps): React.ReactElement | null {
  const [activeDropdown, setActiveDropdown] = useState<DropdownType>(null);
  const [position, setPosition] = useState<ToolbarPosition | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const mergeButtonRef = useRef<HTMLDivElement>(null);

  // Update position when tableElement changes or on scroll
  useEffect(() => {
    if (!isOpen || !tableElement) {
      setPosition(null);
      return;
    }

    function updatePosition() {
      if (tableElement) {
        setPosition(calculateToolbarPosition(tableElement));
      }
    }

    // Initial position
    updatePosition();

    // Update on scroll (capture phase to get all scroll events)
    function handleScroll() {
      updatePosition();
      // Close dropdown when scrolling
      setActiveDropdown(null);
    }

    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', updatePosition);
    
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen, tableElement]);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!activeDropdown) return;
    
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        toolbarRef.current && !toolbarRef.current.contains(target) &&
        dropdownRef.current && !dropdownRef.current.contains(target)
      ) {
        setActiveDropdown(null);
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [activeDropdown]);

  // Close dropdown and toolbar on escape
  useEffect(() => {
    if (!isOpen) return;
    
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (activeDropdown) {
          setActiveDropdown(null);
        } else {
          onClose();
        }
      }
    }
    
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeDropdown, onClose]);

  const toggleDropdown = useCallback((dropdown: DropdownType) => {
    setActiveDropdown(prev => prev === dropdown ? null : dropdown);
  }, []);

  const handleAction = useCallback((action: () => void) => {
    action();
    setActiveDropdown(null);
  }, []);

  const handleMergeMainClick = useCallback(() => {
    if (hasMultipleCellsSelected) {
      actions.mergeSelectedCells();
    } else {
      toggleDropdown('merge');
    }
  }, [hasMultipleCellsSelected, actions, toggleDropdown]);

  if (!isOpen || !tableElement || !position) {
    return null;
  }

  // Position toolbar above or below the table, centered horizontally
  const toolbarStyle: React.CSSProperties = {
    left: position.left,
    top: position.top,
    transform: position.positionBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
  };

  // Get button positions for dropdown anchoring
  function getButtonRect(buttonIndex: number): DOMRect | null {
    if (!toolbarRef.current) return null;
    const buttons = toolbarRef.current.querySelectorAll('button');
    const button = buttons[buttonIndex];
    return button?.getBoundingClientRect() ?? null;
  }

  function getMergeButtonRect(): DOMRect | null {
    return mergeButtonRef.current?.getBoundingClientRect() ?? null;
  }

  function renderDropdown() {
    if (!activeDropdown) return null;
    
    let buttonRect: DOMRect | null = null;
    
    if (activeDropdown === 'merge') {
      buttonRect = getMergeButtonRect();
    } else {
      // Map dropdown type to button index
      const buttonIndexMap: Record<'column' | 'row', number> = {
        column: 0,
        row: 1,
      };
      buttonRect = getButtonRect(buttonIndexMap[activeDropdown]);
    }
    
    if (!buttonRect) return null;
    
    const dropdownStyle: React.CSSProperties = {
      left: buttonRect.left,
      top: buttonRect.bottom + 4,
    };
    
    // Adjust if dropdown would go off-screen
    if (typeof window !== 'undefined') {
      const maxLeft = window.innerWidth - 180;
      if (buttonRect.left > maxLeft) {
        dropdownStyle.left = maxLeft;
      }
    }
    
    return createPortal(
      <div ref={dropdownRef} className="fixed z-1002 min-w-40 rounded-[4px] border border-grey-alpha/20 bg-panel-default p-1 shadow-[0_4px_12px_--alpha(var(--lw-color-grey-alpha)/20%)]" style={dropdownStyle}>
        {activeDropdown === 'column' && (
          <>
            <DropdownItem label="Header column" onClick={() => actions.toggleHeaderColumn()}>
              <span
                className="ml-auto"
                onClick={(event) => event.stopPropagation()}
                onMouseDown={(event) => event.stopPropagation()}
              >
                <ToggleSwitch
                  value={hasHeaderColumn}
                  setValue={() => actions.toggleHeaderColumn()}
                  smallVersion
                />
              </span>
            </DropdownItem>
            <div className="my-1 h-px bg-grey-alpha/15" />
            <DropdownItem icon="←" label="Insert column left" onClick={() => handleAction(actions.insertColumnLeft)} />
            <DropdownItem icon="→" label="Insert column right" onClick={() => handleAction(actions.insertColumnRight)} />
            <DropdownItem icon="×" label="Delete column" onClick={() => handleAction(actions.deleteColumn)} danger />
          </>
        )}
        {activeDropdown === 'row' && (
          <>
            <DropdownItem label="Header row" onClick={() => actions.toggleHeaderRow()}>
              <span
                className="ml-auto"
                onClick={(event) => event.stopPropagation()}
                onMouseDown={(event) => event.stopPropagation()}
              >
                <ToggleSwitch
                  value={hasHeaderRow}
                  setValue={() => actions.toggleHeaderRow()}
                  smallVersion
                />
              </span>
            </DropdownItem>
            <div className="my-1 h-px bg-grey-alpha/15" />
            <DropdownItem icon="↑" label="Insert row above" onClick={() => handleAction(actions.insertRowAbove)} />
            <DropdownItem icon="↓" label="Insert row below" onClick={() => handleAction(actions.insertRowBelow)} />
            <DropdownItem icon="×" label="Delete row" onClick={() => handleAction(actions.deleteRow)} danger />
          </>
        )}
        {activeDropdown === 'merge' && (
          <>
            <DropdownItem icon="⬆" label="Merge cell up" onClick={() => handleAction(actions.mergeCellUp)} disabled={!mergeCapabilities.canMergeUp} />
            <DropdownItem icon="➡" label="Merge cell right" onClick={() => handleAction(actions.mergeCellRight)} disabled={!mergeCapabilities.canMergeRight} />
            <DropdownItem icon="⬇" label="Merge cell down" onClick={() => handleAction(actions.mergeCellDown)} disabled={!mergeCapabilities.canMergeDown} />
            <DropdownItem icon="⬅" label="Merge cell left" onClick={() => handleAction(actions.mergeCellLeft)} disabled={!mergeCapabilities.canMergeLeft} />
            <div className="my-1 h-px bg-grey-alpha/15" />
            <DropdownItem label="Split cell vertically" onClick={() => handleAction(actions.splitCellVertically)} disabled={!mergeCapabilities.canSplitVertically} />
            <DropdownItem label="Split cell horizontally" onClick={() => handleAction(actions.splitCellHorizontally)} disabled={!mergeCapabilities.canSplitHorizontally} />
          </>
        )}
      </div>,
      document.body
    );
  }

  return createPortal(
    <div ref={toolbarRef} className="fixed z-1001 flex items-center gap-0.5 rounded-[4px] border border-grey-alpha/20 bg-panel-default p-1 shadow-[0_2px_8px_--alpha(var(--lw-color-grey-alpha)/15%)]" style={toolbarStyle}>
      {/* Column operations */}
      <button
        type="button"
        className={classNames(
          TOOLBAR_BUTTON_CLASSES,
          activeDropdown === 'column' ? "bg-grey-alpha/15" : "bg-transparent",
        )}
        onClick={() => toggleDropdown('column')}
        title="Column"
      >
        <ColumnIcon className="block size-4" />
        <span className="ml-0.5 text-[8px]">▼</span>
      </button>
      
      {/* Row operations */}
      <button
        type="button"
        className={classNames(
          TOOLBAR_BUTTON_CLASSES,
          activeDropdown === 'row' ? "bg-grey-alpha/15" : "bg-transparent",
        )}
        onClick={() => toggleDropdown('row')}
        title="Row"
      >
        <RowIcon className="block size-4" />
        <span className="ml-0.5 text-[8px]">▼</span>
      </button>
      
      {/* Merge/Split operations - split button */}
      <div
        ref={mergeButtonRef}
        // Shared hover effect for the whole button group
        className="group/split-button flex items-center rounded-sm hover:bg-grey-alpha/8"
      >
        <button
          type="button"
          className="flex h-7 cursor-pointer items-center justify-center rounded-l-sm rounded-r-none border-none bg-transparent px-2 py-1.5 text-[14px] text-normal hover:bg-grey-alpha/8 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
          onClick={handleMergeMainClick}
          title={hasMultipleCellsSelected ? "Merge selected cells" : "Merge cells"}
        >
          <MergeIcon className="block size-4" />
        </button>
        <div className="h-4 w-px bg-grey-alpha/30 opacity-0 transition-opacity duration-150 group-hover/split-button:opacity-100" />
        <button
          type="button"
          className={classNames(
            "flex h-7 cursor-pointer items-center justify-center rounded-l-none rounded-r-sm border-none px-1 py-1.5 text-[8px] text-normal hover:bg-grey-alpha/8",
            activeDropdown === 'merge' ? "bg-grey-alpha/15" : "bg-transparent",
          )}
          onClick={() => toggleDropdown('merge')}
          title="Merge/split options"
        >
          <span>▼</span>
        </button>
      </div>
      
      {renderDropdown()}
    </div>,
    document.body
  );
}

export default TableToolbarPanel;
