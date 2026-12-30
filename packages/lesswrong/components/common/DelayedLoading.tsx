import React from 'react';
import classNames from 'classnames';

/**
 * Similar to the <Loading> component, except that the animation waits 1.0s
 * before appearing. Use in contexts where a loading placeholder might be
 * necessary, but would look bad if the load turns out to be fast.
 */
export const DelayedLoading = ({className, white}: {
  className?: string,
  white?: boolean
}) => {
  return (
    <div className={classNames(
      "mx-auto block h-2.5 max-w-[100px] text-center [&_div]:inline-block [&_div]:size-2.5 [&_div]:animate-[sk-bouncedelay_1.4s_infinite_ease-in-out_both] [&_div]:rounded-full",
      white ? "[&_div]:bg-grey-0" : "[&_div]:bg-grey-alpha/55",
      className,
    )}>
      <div className="mr-[5px] [animation-delay:0.68s]!"></div>
      <div className="mr-[5px] [animation-delay:0.84s]!"></div>
      <div className="mr-0 [animation-delay:1.0s]!"></div>
    </div>
  );
}
