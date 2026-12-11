import React from 'react';
import CalendarDaysIcon from '@heroicons/react/24/outline/CalendarDaysIcon';
import { SearchDatePeriod, SearchDateRange, allTime, searchDatePeriods } from '@/lib/search/searchFilters';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import SearchSegmentedControl, { SearchSegment, foldSegmentsBelow } from './SearchSegmentedControl';

const styles = defineStyles("SearchDatePresetsBar", () => ({
  // The five presets measure 363px side by side in Safari.
  root: foldSegmentsBelow(368),
}));

const searchDatePresetLabels: Record<SearchDatePeriod, string> = {
  day: "Past day",
  week: "Past week",
  month: "Past month",
  year: "Past year",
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
  ...[...searchDatePeriods].map((period) => ({value: period, label: searchDatePresetLabels[period]})),
];

const SearchDatePresetsBar = ({value, onChange}: {
  value: SearchDateRange,
  onChange: (value: SearchDateRange) => void,
}) => {
  const classes = useStyles(styles);
  const choice = dateChoice(value);
  const choose = (next: SearchDateChoice) => onChange(next === "all" ? allTime : {t: "Past", period: next});
  return <SearchSegmentedControl
    label="Timeframe"
    segments={dateSegments}
    value={choice}
    onChange={choose}
    fullWidth
    folded={{Icon: CalendarDaysIcon, uncheckedLabel: "Custom range", className: classes.root}}
  />;
};

export default SearchDatePresetsBar;
