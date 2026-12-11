import React, { useEffect, useId, useRef, useState } from 'react';
import classNames from 'classnames';
import GlobeAltIcon from '@heroicons/react/24/outline/GlobeAltIcon';
import ChevronDownIcon from '@heroicons/react/20/solid/ChevronDownIcon';
import CheckIcon from '@heroicons/react/20/solid/CheckIcon';
import { SearchIndexCollectionName } from '@/lib/search/searchUtil';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { searchKinds } from './SearchKindBar';

const styles = defineStyles("SearchKindMenu", (theme: ThemeType) => ({
  root: {
    position: "relative",
    display: "inline-flex",
    minWidth: 0,
  },
  button: {
    ...theme.typography.body2,
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    minWidth: 0,
    minHeight: 31,
    padding: "4px 8px",
    boxSizing: "border-box",
    fontSize: 14,
    fontWeight: 500,
    lineHeight: "23px",
    whiteSpace: "nowrap",
    color: theme.palette.tab.inactive.text,
    backgroundColor: theme.palette.panelBackground.default,
    border: "none",
    borderRadius: 3,
    cursor: "pointer",
    "@media (pointer: coarse)": {minHeight: 40},
    '&:hover, &[aria-expanded="true"]': {color: theme.palette.tab.inactive.hover.text},
    "&:focus-visible": {outline: `1px solid ${theme.palette.grey[500]}`, outlineOffset: -1},
  },
  label: {overflow: "hidden", textOverflow: "ellipsis"},
  icon: {width: 16, height: 16, flexShrink: 0},
  chevron: {
    width: 16, height: 16, flexShrink: 0, color: theme.palette.text.dim,
    transition: "transform 150ms ease-out",
    "@media (prefers-reduced-motion: reduce)": {transition: "none"},
  },
  chevronOpen: {transform: "rotate(180deg)"},
  menu: {
    position: "absolute",
    top: "calc(100% + 4px)",
    left: 0,
    zIndex: theme.zIndexes.lwPopper,
    minWidth: 180,
    padding: "4px 0",
    backgroundColor: theme.palette.panelBackground.default,
    borderRadius: 3,
    boxShadow: theme.palette.boxShadow.default,
  },
  item: {
    ...theme.typography.body2,
    display: "flex",
    alignItems: "center",
    gap: 8,
    width: "100%",
    minHeight: 36,
    padding: "4px 12px",
    boxSizing: "border-box",
    fontSize: 14,
    fontWeight: 500,
    textAlign: "left",
    color: theme.palette.text.normal,
    background: "transparent",
    border: "none",
    cursor: "pointer",
    "@media (pointer: coarse)": {minHeight: 44},
    "&:focus-visible": {backgroundColor: theme.palette.greyAlpha(0.05), outline: "none"},
    "@media (hover: hover)": {"&:hover": {backgroundColor: theme.palette.greyAlpha(0.05)}},
  },
  itemIcon: {width: 16, height: 16, flexShrink: 0, color: theme.palette.text.dim},
  itemLabel: {flex: 1},
  checkbox: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: 14,
    height: 14,
    flexShrink: 0,
    boxSizing: "border-box",
    border: `1.5px solid ${theme.palette.greyAlpha(0.45)}`,
    borderRadius: 2,
  },
  checkboxChecked: {
    borderColor: theme.palette.primary.main,
    backgroundColor: theme.palette.primary.main,
  },
  check: {width: 12, height: 12, color: theme.palette.text.alwaysWhite},
}));

const MenuCheckbox = ({checked}: {checked: boolean}) => {
  const classes = useStyles(styles);
  return <span aria-hidden="true" className={classNames(classes.checkbox, {[classes.checkboxChecked]: checked})}>
    {checked && <CheckIcon className={classes.check} />}
  </span>;
};

/** The kind chips folded into one button, for widths where the chips don't fit. */
const SearchKindMenu = ({enabled, onToggle, onClear, className}: {
  enabled: SearchIndexCollectionName[],
  onToggle: (type: SearchIndexCollectionName) => void,
  onClear: () => void,
  className?: string,
}) => {
  const classes = useStyles(styles);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const isAll = !enabled.length || enabled.length === searchKinds.length;
  const selected = searchKinds.filter(({type}) => enabled.includes(type));
  const ButtonIcon = (!isAll && selected.length === 1) ? selected[0].Icon : GlobeAltIcon;
  const label = isAll ? "All" : selected.map(kind => kind.label).join(", ");

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Escape" || !open) return;
    event.stopPropagation();
    setOpen(false);
    buttonRef.current?.focus();
  };

  return <div ref={rootRef} className={classNames(classes.root, className)} onKeyDown={onKeyDown}>
    <button ref={buttonRef} type="button" className={classes.button}
      aria-expanded={open} aria-controls={menuId}
      aria-label={`Search content kinds: ${label}`}
      onClick={() => setOpen(!open)}>
      <ButtonIcon aria-hidden="true" className={classes.icon} />
      <span className={classes.label}>{label}</span>
      <ChevronDownIcon aria-hidden="true" className={classNames(classes.chevron, {[classes.chevronOpen]: open})} />
    </button>
    {open && <div id={menuId} className={classes.menu} role="group" aria-label="Search content kinds">
      <button type="button" role="checkbox" aria-checked={isAll} className={classes.item} onClick={onClear}>
        <MenuCheckbox checked={isAll} />
        <GlobeAltIcon aria-hidden="true" className={classes.itemIcon} />
        <span className={classes.itemLabel}>All</span>
      </button>
      {searchKinds.map(({type, label, Icon}) => <button key={type} type="button" role="checkbox"
        aria-checked={enabled.includes(type)} className={classes.item} onClick={() => onToggle(type)}>
        <MenuCheckbox checked={enabled.includes(type)} />
        <Icon className={classes.itemIcon} />
        <span className={classes.itemLabel}>{label}</span>
      </button>)}
    </div>}
  </div>;
};

export default SearchKindMenu;
