import React from 'react';
import { SearchDatePeriod, SearchDateRange, allTime, searchDatePeriods } from '@/lib/search/searchFilters';
import SearchSegmentedControl, { SearchSegment } from './SearchSegmentedControl';

export const searchDatePresetLabels: Record<SearchDatePeriod, {label: string, shortLabel: string}> = {
  day: {label: "Past day", shortLabel: "Day"},
  week: {label: "Past week", shortLabel: "Week"},
  month: {label: "Past month", shortLabel: "Month"},
  year: {label: "Past year", shortLabel: "Year"},
};

type SearchDateChoice = SearchDatePeriod | "all";

function dateChoice(range: SearchDateRange): SearchDateChoice | undefined {
  switch (range.t) {
    case "All":
      return "all";
    case "Past":
      return range.period;
    case "Range":
      return undefined;
  }
}

const dateSegments: SearchSegment<SearchDateChoice>[] = [
  {value: "all", label: "All time"},
  ...[...searchDatePeriods].map((period) => ({value: period, label: searchDatePresetLabels[period].shortLabel, ariaLabel: searchDatePresetLabels[period].label})),
];

const SearchDatePresetsBar = ({value, onChange}: {
  value: SearchDateRange,
  onChange: (value: SearchDateRange) => void,
}) => {
  return <SearchSegmentedControl
    label="Timeframe"
    segments={dateSegments}
    value={dateChoice(value)}
    onChange={(next) => onChange(next === "all" ? allTime : {t: "Past", period: next})}
    fullWidth
  />;
};

export default SearchDatePresetsBar;
