import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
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

const styles = defineStyles('IframeWidgetLayoutMenu', (theme: ThemeType) => ({
  icon: {
    width: 16,
    height: 16,
  },
  sectionLabel: {
    margin: '8px 16px 2px',
    color: theme.palette.grey[600],
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: 12,
    lineHeight: '16px',
    '&:not(:first-child)': {
      marginTop: 4,
      paddingTop: 8,
      borderTop: theme.palette.greyBorder('1px', 0.1),
    },
  },
  note: {
    margin: '8px 16px',
    maxWidth: 220,
    color: theme.palette.grey[600],
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: 12,
    lineHeight: '16px',
  },
  item: {
    width: 'calc(100% - 16px)',
    alignItems: 'center',
  },
  check: {
    width: 16,
    height: 16,
    marginLeft: 16,
  },
}));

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
  const classes = useStyles(styles);
  return (
    <DropDownItem className={classes.item} active={selected} disabled={disabled} onClick={onClick}>
      {label}
      {selected && <ForumIcon icon="Check" className={classes.check} />}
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
  const classes = useStyles(styles);
  const displayedWidth = canBeFloated ? layout.width : IFRAME_WIDGET_FULL_WIDTH;
  const hasSide = canBeFloated && isFloatWidth(layout.width);

  return (
    <DropDown
      buttonClassName={buttonClassName}
      buttonAriaLabel="Widget settings"
      buttonIcon={<ForumIcon icon="Settings" className={classes.icon} />}
      hideChevron
    >
      <div className={classes.sectionLabel}>Width</div>
      {IFRAME_WIDGET_WIDTHS.map((width) => (
        <MenuItem
          key={width}
          label={WIDTH_LABELS[width]}
          selected={width === displayedWidth}
          disabled={!canBeFloated}
          onClick={() => onLayoutChange({ ...layout, width })}
        />
      ))}
      <div className={classes.sectionLabel}>Side</div>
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
        <div className={classes.note}>A widget inside another block is always as wide as that block.</div>
      )}
      <div className={classes.sectionLabel}>Position</div>
      {WIDGET_MOVE_DIRECTIONS.map((direction) => (
        <MenuItem key={direction} label={MOVE_LABELS[direction]} onClick={() => onMove(direction)} />
      ))}
    </DropDown>
  );
}
