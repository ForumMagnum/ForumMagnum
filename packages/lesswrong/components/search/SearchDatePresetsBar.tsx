import React, { useCallback, useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import CalendarDaysIcon from '@heroicons/react/24/outline/CalendarDaysIcon';
import { SearchDatePeriod, SearchDateRange, allTime, searchDatePeriods } from '@/lib/search/searchFilters';
import SearchSegmentedControl, { SearchSegment } from './SearchSegmentedControl';
import Button from '@/lib/vendor/@material-ui/core/src/Button';

const FIELD_CLASSES = "flex items-center gap-2 text-[13px] text-normal";
const DATE_INPUT_CLASSES = "box-border h-8 min-w-0 flex-1 rounded-sm border-none bg-grey-alpha/5 px-2 py-0 text-[13px] text-normal focus-visible:outline focus-visible:outline-grey-500";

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

  return <div ref={rootRef} className="absolute top-[calc(100%_+_4px)] left-0 z-lw-popper box-border flex w-full max-w-80 flex-col gap-2 rounded-sm border border-grey-alpha/15 bg-paper px-3 pt-3 pb-2 shadow-[0_4px_16px_--alpha(var(--lw-color-grey-alpha)/20%)]" role="dialog" aria-label="Custom date range"
    onKeyDown={(event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      } else if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
        event.preventDefault();
        apply();
      }
    }}>
    <label className={classNames(FIELD_CLASSES, "type-body2")}>
      <span className="min-w-10">From</span>
      <input ref={fromRef} type="date" className={classNames(DATE_INPUT_CLASSES, "type-body2")} value={from} max={to || undefined}
        onChange={(event) => setFrom(event.currentTarget.value)} />
    </label>
    <label className={classNames(FIELD_CLASSES, "type-body2")}>
      <span className="min-w-10">To</span>
      <input type="date" className={classNames(DATE_INPUT_CLASSES, "type-body2")} value={to} min={from || undefined}
        onChange={(event) => setTo(event.currentTarget.value)} />
    </label>
    <div className="flex justify-end">
      <Button onClick={onClose}>Cancel</Button>
      <Button color="primary" onClick={apply}>Apply</Button>
    </div>
  </div>;
}

const SearchDatePresetsBar = ({value, onChange}: {
  value: SearchDateRange,
  onChange: (value: SearchDateRange) => void,
}) => {
  const [editingRange, setEditingRange] = useState(false);
  const closeRange = useCallback(() => setEditingRange(false), []);
  const choose = (next: SearchDateChoice) => {
    if (next === "custom") setEditingRange(true);
    else onChange(next === "all" ? allTime : {t: "Past", period: next});
  };
  return <div className="relative">
    <SearchSegmentedControl
      label="Timeframe"
      segments={dateSegments}
      value={dateChoice(value)}
      onChange={choose}
      fullWidth
      folded={{Icon: CalendarDaysIcon, className: classNames(
        // The six choices measure about 450px side by side.
        "@container @min-[464px]:[&>:not([role='radiogroup'])]:hidden @max-[464px]:[&>[role='radiogroup']]:hidden",
      )}}
    />
    {editingRange && <SearchDateRangePopup value={value} onApply={onChange} onClose={closeRange} />}
  </div>;
};

export default SearchDatePresetsBar;
