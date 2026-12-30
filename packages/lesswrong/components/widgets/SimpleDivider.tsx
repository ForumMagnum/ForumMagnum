import React from 'react';
import classNames from 'classnames';

/**
 * Derived from the material-UI 'divider' component. This creates a simple
 * horizontal rule; not to be confused with Divider, which puts a fancy logo
 * in the middle.
 */
export const SimpleDivider = ({className}: {
  className?: string
}) => {
  return <hr className={classNames("m-0 h-px shrink-0 border-none bg-grey-alpha/12", className)} />;
}

export default SimpleDivider;
