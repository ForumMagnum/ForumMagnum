import React, { useRef } from 'react';
import classNames from 'classnames';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';
import SearchDropdown from './SearchDropdown';

const styles = defineStyles("SearchSegmentedControl", (theme: ThemeType) => ({
  root: {
    display: "inline-flex",
    maxWidth: "100%",
    gap: 4,
    boxSizing: "border-box",
  },
  fullWidth: {
    display: "flex",
    width: "100%",
  },
  // Below md a full-width control folds into a menu, under its row's label.
  wideOnly: {[breakpoints.down('sm')]: {display: "none"}},
  narrowOnly: {[breakpoints.up('md')]: {'&&': {display: "none"}}},
  segment: {
    ...theme.typography.body2,
    flex: "1 1 auto",
    minWidth: 0,
    minHeight: 31,
    padding: "4px 8px",
    boxSizing: "border-box",
    border: "none",
    borderRadius: 3,
    backgroundColor: theme.palette.panelBackground.default,
    color: theme.palette.tab.inactive.text,
    fontSize: 14,
    fontWeight: 500,
    lineHeight: "23px",
    whiteSpace: "nowrap",
    cursor: "pointer",
    transition: "background-color 200ms, color 200ms",
    "@media (prefers-reduced-motion: reduce)": {transition: "none"},
    "@media (pointer: coarse)": {minHeight: 38},
    "&:hover": {
      color: theme.palette.tab.inactive.hover.text,
    },
    "&:focus-visible": {
      outline: `1px solid ${theme.palette.grey[500]}`,
      outlineOffset: 1,
    },
  },
  checked: {
    backgroundColor: theme.palette.tab.active.background,
    color: theme.palette.text.alwaysWhite,
    "&:hover": {
      color: theme.palette.text.alwaysWhite,
      backgroundColor: theme.palette.tab.active.hover.background,
    },
  },
}));

export interface SearchSegment<T extends string> {
  value: T,
  label: string,
  ariaLabel?: string,
}

const SearchSegmentedControl = <T extends string>({label, segments, value, onChange, fullWidth, foldedIcon, foldedLabel, className}: {
  label: string,
  segments: SearchSegment<T>[],
  value: T | undefined,
  onChange: (value: T) => void,
  fullWidth?: boolean,
  foldedIcon?: React.ComponentType<{className?: string}>,
  /** The folded button's text when no segment is checked. */
  foldedLabel?: string,
  className?: string,
}) => {
  const classes = useStyles(styles);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const checkedIndex = segments.findIndex(segment => segment.value === value);
  const tabStop = checkedIndex === -1 ? 0 : checkedIndex;

  const select = (index: number) => {
    onChange(segments[index].value);
    buttons.current[index]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = segments.length - 1;
    const target = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowDown: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    select(target);
  };

  const segmentsGroup = <div role="radiogroup" aria-label={label} className={classNames(classes.root, {[classes.fullWidth]: fullWidth, [classes.wideOnly]: fullWidth}, className)}>
    {segments.map((segment, index) => <button
      key={segment.value}
      ref={(element) => { buttons.current[index] = element; }}
      type="button"
      role="radio"
      aria-checked={index === checkedIndex}
      aria-label={segment.ariaLabel}
      tabIndex={index === tabStop ? 0 : -1}
      className={classNames(classes.segment, {[classes.checked]: index === checkedIndex})}
      onClick={() => select(index)}
      onKeyDown={(event) => onKeyDown(event, index)}
    >
      {segment.label}
    </button>)}
  </div>;

  if (!fullWidth) return segmentsGroup;
  return <>
    {segmentsGroup}
    <SearchDropdown
      className={classNames(classes.narrowOnly, className)}
      label={label}
      buttonLabel={segments[checkedIndex]?.label ?? foldedLabel ?? ""}
      ButtonIcon={foldedIcon}
      options={segments.map((segment) => ({key: segment.value, label: segment.label, checked: segment.value === value, onSelect: () => onChange(segment.value)}))}
    />
  </>;
};

export default SearchSegmentedControl;
