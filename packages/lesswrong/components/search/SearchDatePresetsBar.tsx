import React from 'react';
import CalendarDaysIcon from '@heroicons/react/24/outline/CalendarDaysIcon';
import { SearchDatePeriod, SearchDateRange, allTime, searchDatePeriods } from '@/lib/search/searchFilters';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import SearchSegmentedControl, { SearchSegment } from './SearchSegmentedControl';
import SearchDropdown from './SearchDropdown';

// Narrower than the five presets side by side (361px), they fold into a menu, as the kind chips do.
const oneRowMinWidth = 364;

const styles = defineStyles("SearchDatePresetsBar", () => ({
  root: {
    containerType: "inline-size",
    [`@container (width < ${oneRowMinWidth}px)`]: {'& $segments': {display: "none"}},
    [`@container (width >= ${oneRowMinWidth}px)`]: {'& $menu': {display: "none"}},
  },
  segments: {},
  menu: {},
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
  return <div className={classes.root}>
    <SearchSegmentedControl
      className={classes.segments}
      label="Timeframe"
      segments={dateSegments}
      value={choice}
      onChange={choose}
      fullWidth
      foldedIcon={CalendarDaysIcon}
      foldedLabel="Custom range"
    />
    <SearchDropdown
      className={classes.menu}
      label="Timeframe"
      buttonLabel={dateSegments.find(segment => segment.value === choice)?.label ?? "Custom range"}
      ButtonIcon={CalendarDaysIcon}
      options={dateSegments.map(({value, label}) => ({key: value, label, checked: value === choice, onSelect: () => choose(value)}))}
    />
  </div>;
};

export default SearchDatePresetsBar;
