import React from 'react';
import classNames from 'classnames';
import { Typography } from "../common/Typography";

export function DialogTitle(props: {
  className?: string,
  disableTypography?: boolean,
  children: React.ReactNode,
}) {
  const { children, className, disableTypography=false } = props;
  return (
    <div className={classNames("m-0 flex-none px-6 pt-6 pb-5", className)}>
      {disableTypography ? children : <Typography variant="title">{children}</Typography>}
    </div>
  );
}
