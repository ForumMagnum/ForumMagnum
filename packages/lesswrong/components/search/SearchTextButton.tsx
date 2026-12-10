import React from 'react';
import classNames from 'classnames';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("SearchTextButton", (theme: ThemeType) => ({
  root: {
    ...theme.typography.body2,
    minHeight: 40, border: "none", background: "transparent",
    color: theme.palette.primary.main, cursor: "pointer", padding: "0 8px",
    "&:focus-visible": {outline: `1px solid ${theme.palette.grey[500]}`},
  },
  emphasized: {
    fontWeight: 600,
    padding: "0 12px",
  },
}));

export default function SearchTextButton({emphasized = false, onClick, children}: {
  emphasized?: boolean,
  onClick: () => void,
  children: React.ReactNode,
}) {
  const classes = useStyles(styles);
  return <button type="button" className={classNames(classes.root, {[classes.emphasized]: emphasized})} onClick={onClick}>{children}</button>;
}
