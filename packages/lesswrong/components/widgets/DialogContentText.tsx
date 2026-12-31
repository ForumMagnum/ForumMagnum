import React from 'react';
import classNames from 'classnames';
import { Typography } from "../common/Typography";

export function DialogContentText({className, children}: {
  className?: string
  children?: React.ReactNode
}) {
  return <Typography component="p" variant="subheading" className={classNames("text-secondary", className)}>
    {children}
  </Typography>
}
