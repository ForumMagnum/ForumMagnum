import React from 'react';
import Loading from '../vulcan-core/Loading';

/**
 * Similar to the <Loading> component, except that the animation waits 1.0s
 * before appearing. Use in contexts where a loading placeholder might be
 * necessary, but would look bad if the load turns out to be fast.
 */
export const DelayedLoading = ({className, white}: {
  className?: string,
  white?: boolean
}) => <Loading delayed className={className} white={white} />;
