import React, { useCallback, useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import CalendarDaysIcon from '@heroicons/react/24/outline/CalendarDaysIcon';
import { SearchDatePeriod, SearchDateRange, allTime, searchDatePeriods } from '@/lib/search/searchFilters';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import SearchSegmentedControl, { SearchSegment, foldSegmentsBelow } from './SearchSegmentedControl';
import Button from '@/lib/vendor/@material-ui/core/src/Button';

const styles = defineStyles("SearchDatePresetsBar", (theme: ThemeType) => ({
  root: {position: "relative"},
  // The six choices measure about 450px side by side.
  segments: foldSegmentsBelow(464),
  popup: {
    position: "absolute",
    top: "calc(100% + 4px)",
    left: 0,
    zIndex: theme.zIndexes.lwPopper,
    width: "100%",
    maxWidth: 320,
    boxSizing: "border-box",
    padding: "12px 12px 8px",
    display: "flex",
    flexDirection: "column",
    gap: 8,
    backgroundColor: theme.palette.background.paper,
    border: `1px solid ${theme.palette.greyAlpha(0.15)}`,
    borderRadius: 3,
    boxShadow: `0 4px 16px ${theme.palette.boxShadowColor(0.2)}`,
  },
  field: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: 13,
    color: theme.palette.text.normal,
  },
  fieldLabel: {minWidth: 40},
  dateInput: {
    flex: 1,
    minWidth: 0,
    height: 32,
    padding: "0 8px",
    boxSizing: "border-box",
    fontSize: 13,
    color: theme.palette.text.normal,
    backgroundColor: theme.palette.greyAlpha(0.05),
    border: "none",
    borderRadius: 3,
    "&:focus-visible": {outline: `1px solid ${theme.palette.grey[500]}`},
  },
  actions: {display: "flex", justifyContent: "flex-end"},
}));

const searchDatePresetLabels: Record<SearchDatePeriod, string> = {
  day: "Past day",
  week: "Past week",
  month: "Past month",
  year: "Past year",
};

type SearchDateChoice = SearchDatePeriod | "all" | "custom";

function dateChoice(range: SearchDateRange): SearchDateChoice {
  switch (range.t) {
    case "All":
      return "all";
    case "Past":
      return range.period;
    case "Range":
      return "custom";
  }
}

const dateSegments: SearchSegment<SearchDateChoice>[] = [
  {value: "custom", label: "Custom range"},
  {value: "all", label: "All time"},
  ...[...searchDatePeriods].map((period) => ({value: period, label: searchDatePresetLabels[period]})),
];

// Whole UTC days, as the search URL's from and to.
const toDay = (ms: number | undefined) => ms === undefined ? "" : new Date(ms).toISOString().slice(0, 10);
const fromDay = (day: string, end: boolean) => day ? Date.parse(`${day}T${end ? "23:59:59.999" : "00:00:00.000"}Z`) : undefined;

function SearchDateRangePopup({value, onApply, onClose}: {
  value: SearchDateRange,
  onApply: (value: SearchDateRange) => void,
  onClose: () => void,
}) {
  const classes = useStyles(styles);
  const rootRef = useRef<HTMLDivElement>(null);
  const fromRef = useRef<HTMLInputElement>(null);
  const [from, setFrom] = useState(value.t === "Range" ? toDay(value.start) : "");
  const [to, setTo] = useState(value.t === "Range" ? toDay(value.end) : "");

  useEffect(() => {
    fromRef.current?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [onClose]);

  const apply = () => {
    onApply(from || to ? {t: "Range", start: fromDay(from, false), end: fromDay(to, true)} : allTime);
    onClose();
  };

  return <div ref={rootRef} className={classes.popup} role="dialog" aria-label="Custom date range"
    onKeyDown={(event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      } else if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
        event.preventDefault();
        apply();
      }
    }}>
    <label className={classNames("type-body2", classes.field)}>
      <span className={classes.fieldLabel}>From</span>
      <input ref={fromRef} type="date" className={classNames("type-body2", classes.dateInput)} value={from} max={to || undefined}
        onChange={(event) => setFrom(event.currentTarget.value)} />
    </label>
    <label className={classNames("type-body2", classes.field)}>
      <span className={classes.fieldLabel}>To</span>
      <input type="date" className={classNames("type-body2", classes.dateInput)} value={to} min={from || undefined}
        onChange={(event) => setTo(event.currentTarget.value)} />
    </label>
    <div className={classes.actions}>
      <Button onClick={onClose}>Cancel</Button>
      <Button color="primary" onClick={apply}>Apply</Button>
    </div>
  </div>;
}

const SearchDatePresetsBar = ({value, onChange}: {
  value: SearchDateRange,
  onChange: (value: SearchDateRange) => void,
}) => {
  const classes = useStyles(styles);
  const [editingRange, setEditingRange] = useState(false);
  const closeRange = useCallback(() => setEditingRange(false), []);
  const choose = (next: SearchDateChoice) => {
    if (next === "custom") setEditingRange(true);
    else onChange(next === "all" ? allTime : {t: "Past", period: next});
  };
  return <div className={classes.root}>
    <SearchSegmentedControl
      label="Timeframe"
      segments={dateSegments}
      value={dateChoice(value)}
      onChange={choose}
      fullWidth
      folded={{Icon: CalendarDaysIcon, className: classes.segments}}
    />
    {editingRange && <SearchDateRangePopup value={value} onApply={onChange} onClose={closeRange} />}
  </div>;
};

export default SearchDatePresetsBar;
