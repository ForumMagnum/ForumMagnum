import React from 'react';
import classNames from 'classnames';
import { cloneChildrenWithClassName } from '@/lib/vendor/@material-ui/core/src/utils/reactHelpers';

export function DialogActions(props: {
  className?: string
  disableActionSpacing?: boolean;
  children?: React.ReactNode
}) {
  const { disableActionSpacing=false, children, className } = props;

  return (
    <div className={classNames("mx-1 my-2 flex flex-none items-center justify-end", className)}>
      {disableActionSpacing ? children : cloneChildrenWithClassName(children, "mx-1 my-0")}
    </div>
  );
}
