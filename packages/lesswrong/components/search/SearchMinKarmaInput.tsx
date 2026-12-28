import React from 'react';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { maxMinKarmaDigits } from '@/lib/search/searchFilters';
import { searchPickerFieldStyles } from './SearchFilterPills';
import { parseMinKarma } from './searchPageUrl';

const styles = defineStyles("SearchMinKarmaInput", (theme: ThemeType) => ({
  field: searchPickerFieldStyles(theme),
}));

export default function SearchMinKarmaInput({value, onChange}: {
  value: number | undefined,
  onChange: (value: number | undefined) => void,
}) {
  const classes = useStyles(styles);
  return <div className={classes.field}>
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-label="Minimum karma"
      placeholder="Any"
      maxLength={maxMinKarmaDigits}
      value={value ?? ""}
      onChange={(event) => onChange(parseMinKarma(event.currentTarget.value.replace(/\D/g, "")))}
    />
  </div>;
}
