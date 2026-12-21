import React from 'react';
import classNames from 'classnames';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("SearchChip", (theme: ThemeType) => ({
  chip: {
    ...theme.typography.body2,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: "3px 8px",
    flexShrink: 0,
    whiteSpace: "nowrap",
    fontSize: 13,
    fontWeight: 500,
    lineHeight: "20px",
    color: theme.palette.tab.inactive.text,
    backgroundColor: theme.palette.panelBackground.default,
    border: "none",
    borderRadius: 3,
    minHeight: 26,
    boxSizing: "border-box",
    cursor: "pointer",
    transition: "background-color 200ms, color 200ms",
    "@media (prefers-reduced-motion: reduce)": {transition: "none"},
    "@media (pointer: coarse)": {minHeight: 40},
    "&:hover": {
      color: theme.palette.tab.inactive.hover.text,
    },
    "&:focus-visible": {
      outline: `1px solid ${theme.palette.grey[500]}`,
      outlineOffset: -1,
    },
  },
  selected: {
    backgroundColor: theme.palette.tab.active.background,
    color: theme.palette.text.alwaysWhite,
    "&:hover": {
      color: theme.palette.text.alwaysWhite,
      backgroundColor: theme.palette.tab.active.hover.background,
    },
  },
  icon: {
    width: 16,
    height: 16,
    flexShrink: 0,
  },
}));

const SearchChip = ({selected, onToggle, Icon, children, className}: {
  selected: boolean,
  onToggle: () => void,
  Icon?: React.ComponentType<{className?: string}>,
  children: React.ReactNode,
  className?: string,
}) => {
  const classes = useStyles(styles);
  return <button
    type="button"
    role="checkbox"
    aria-checked={selected}
    className={classNames(classes.chip, {[classes.selected]: selected}, className)}
    onClick={onToggle}
  >
    {Icon && <Icon className={classes.icon} />}
    {children}
  </button>;
};

export default SearchChip;
