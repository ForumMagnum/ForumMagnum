import React from 'react';
import { SearchDatePeriod, SearchDateRange, allTime, searchDatePeriods } from '@/lib/search/searchFilters';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import SearchSegmentedControl, { SearchSegment } from './SearchSegmentedControl';

// Where the five presets don't fit on one row, they line up in three columns.
const oneRowMinWidth = 340;

const styles = defineStyles("SearchDatePresetsBar", () => ({
  root: {
    containerType: "inline-size",
    [`@container (width < ${oneRowMinWidth}px)`]: {
      '& > [role="radiogroup"]': {display: "grid", gridTemplateColumns: "repeat(3, 1fr)"},
    },
  },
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
  return <div className={classes.root}>
    <SearchSegmentedControl
      label="Timeframe"
      segments={dateSegments}
      value={dateChoice(value)}
      onChange={(next) => onChange(next === "all" ? allTime : {t: "Past", period: next})}
      fullWidth
    />
  </div>;
};

export default SearchDatePresetsBar;
