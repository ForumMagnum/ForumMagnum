import React from 'react';
import classNames from 'classnames';
import { Paper } from './Paper';
import { Typography } from "../common/Typography";

// Derived from material-UI SnackbarContent

export function SnackbarContent({action, className, message}: {
  action: any
  className?: string
  message: React.ReactNode
}) {
  return (
    <Paper
      square
      elevation={6}
      className={classNames(
        "flex flex-wrap items-center bg-panel-default px-6 py-1.5 max-md:grow md:max-w-[568px] md:min-w-72 md:rounded-[4px]",
        className,
      )}
    >
      <Typography variant="body1">
        <div className="px-0 py-2 text-max-intensity">{message}</div>
        {action ? <div className="-mr-2 ml-auto flex items-center pl-6">{action}</div> : null}
      </Typography>
    </Paper>
  );
}

