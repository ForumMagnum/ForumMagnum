import React from 'react';
import ForumIcon from '@/components/common/ForumIcon';
import DropDown, { DropDownItem } from '../../ui/DropDown';
import {
  IFRAME_WIDGET_FULL_WIDTH,
  IFRAME_WIDGET_SIDES,
  IFRAME_WIDGET_WIDTHS,
  isFloatWidth,
  type IframeWidgetLayout,
  type IframeWidgetSide,
  type IframeWidgetWidth,
} from '@/lib/lexical/iframeWidgetLayout';
import { WIDGET_MOVE_DIRECTIONS, type WidgetMoveDirection } from './iframeWidgetEditing';

const SECTION_LABEL_CLASSES = "mx-4 mt-2 mb-0.5 text-[12px] leading-4 text-grey-600 not-first:mt-1 not-first:border-t not-first:border-grey-alpha/10 not-first:pt-2";

const WIDTH_LABELS: Record<IframeWidgetWidth, string> = {
  [IFRAME_WIDGET_FULL_WIDTH]: 'Full width',
  50: 'Half (50%)',
  38: '38%',
  33: 'One third (33%)',
  25: 'One quarter (25%)',
};

const SIDE_LABELS: Record<IframeWidgetSide, string> = {
  left: 'Left of the text',
  right: 'Right of the text',
};

const MOVE_LABELS: Record<WidgetMoveDirection, string> = {
  up: 'Move up',
  down: 'Move down',
};

function MenuItem({ label, selected = false, disabled = false, onClick }: {
  label: string,
  selected?: boolean,
  disabled?: boolean,
  onClick: () => void,
}) {
  return (
    <DropDownItem className="w-[calc(100%_-_16px)] items-center" active={selected} disabled={disabled} onClick={onClick}>
      {label}
      {selected && <ForumIcon icon="Check" className="ml-4 [--icon-size:16px]" />}
    </DropDownItem>
  );
}

/**
 * The settings menu on a widget in the editor: how wide the widget is, which
 * side of the text it's on, and where in the document it is. Settings that
 * don't apply are shown disabled.
 */
export function IframeWidgetLayoutMenu({ layout, canBeFloated, buttonClassName, onLayoutChange, onMove }: {
  layout: IframeWidgetLayout,
  canBeFloated: boolean,
  buttonClassName: string,
  onLayoutChange: (layout: IframeWidgetLayout) => void,
  onMove: (direction: WidgetMoveDirection) => void,
}) {
  const displayedWidth = canBeFloated ? layout.width : IFRAME_WIDGET_FULL_WIDTH;
  const hasSide = canBeFloated && isFloatWidth(layout.width);

  return (
    <DropDown
      buttonClassName={buttonClassName}
      buttonAriaLabel="Widget settings"
      buttonIcon={<ForumIcon icon="Settings" className="[--icon-size:16px]" />}
      hideChevron
    >
      <div className={SECTION_LABEL_CLASSES}>Width</div>
      {IFRAME_WIDGET_WIDTHS.map((width) => (
        <MenuItem
          key={width}
          label={WIDTH_LABELS[width]}
          selected={width === displayedWidth}
          disabled={!canBeFloated}
          onClick={() => onLayoutChange({ ...layout, width })}
        />
      ))}
      <div className={SECTION_LABEL_CLASSES}>Side</div>
      {IFRAME_WIDGET_SIDES.map((side) => (
        <MenuItem
          key={side}
          label={SIDE_LABELS[side]}
          selected={hasSide && side === layout.side}
          disabled={!hasSide}
          onClick={() => onLayoutChange({ ...layout, side })}
        />
      ))}
      {!canBeFloated && (
        <div className="mx-4 my-2 max-w-[220px] text-[12px] leading-4 text-grey-600">A widget inside another block is always as wide as that block.</div>
      )}
      <div className={SECTION_LABEL_CLASSES}>Position</div>
      {WIDGET_MOVE_DIRECTIONS.map((direction) => (
        <MenuItem key={direction} label={MOVE_LABELS[direction]} onClick={() => onMove(direction)} />
      ))}
    </DropDown>
  );
}
