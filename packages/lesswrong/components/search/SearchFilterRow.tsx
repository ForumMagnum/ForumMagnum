import classNames from 'classnames';
import React, { useId } from 'react';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles("SearchFilterRow", (theme: ThemeType) => ({
  root: {
    marginBottom: 36,
    "&:last-child": {marginBottom: 8},
    // In the narrow panel above the hits a label sits close to its control, and sections a third as far apart as in the sidebar.
    [breakpoints.down('sm')]: {marginBottom: 12},
  },
  header: {
    ...theme.typography.body2,
    display: "flex", alignItems: "center", gap: 8, minWidth: 0,
    minHeight: 32, padding: "0 10px",
    [breakpoints.down('sm')]: {minHeight: 20},
  },
  label: {minWidth: 82, fontWeight: 500, fontSize: 13, color: theme.palette.text.normal},
  summary: {flex: "0 1 auto", minWidth: 0, fontSize: 13, color: theme.palette.text.dim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"},
  active: {color: theme.palette.primary.main},
  reset: {
    ...theme.typography.body2, minHeight: 32, padding: "0 8px", border: "none", flexShrink: 0,
    borderRadius: 4,
    background: "transparent", color: theme.palette.primary.main, cursor: "pointer",
    "&:focus-visible": {outline: `1px solid ${theme.palette.grey[500]}`},
    // Its tap target reaches past the narrow header instead of growing it when it appears.
    [breakpoints.down('sm')]: {margin: "-6px 0"},
  },
  controls: {padding: "4px 10px 0", minWidth: 0, [breakpoints.down('sm')]: {paddingTop: 2}},
}));

interface SearchFilterRowProps {
  label: string;
  summary?: string;
  active: boolean;
  onReset: () => void;
  children?: React.ReactNode;
}

export default function SearchFilterRow({label, summary, active, onReset, children}: SearchFilterRowProps) {
  const classes = useStyles(styles);
  const labelId = useId();
  return <div className={classes.root} role="group" aria-labelledby={labelId}>
    <div className={classes.header}>
      <span id={labelId} className={classes.label}>{label}</span>
      {summary && <span className={classNames(classes.summary, {[classes.active]: active})}>{summary}</span>}
      {active && <button type="button" className={classes.reset} aria-label={`Reset ${label.toLowerCase()}`} onClick={onReset}>Reset</button>}
    </div>
    {children !== undefined && <div className={classes.controls}>{children}</div>}
  </div>;
}
