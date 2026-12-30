"use client";
import React from 'react';
import classNames from 'classnames';

const Loading = ({className, white}: {
  className?: string,
  white?: boolean
}) => {
  return (
    <div className={classNames(
      "Loading-spinner mx-auto block h-2.5 max-w-[100px] text-center [&_div]:inline-block [&_div]:size-2.5 [&_div]:animate-[sk-bouncedelay_1.4s_infinite_ease-in-out_both] [&_div]:rounded-full",
      white ? "[&_div]:bg-grey-0" : "[&_div]:bg-grey-alpha/55",
      className,
    )}>
      <div className="mr-[5px] [animation-delay:-0.32s]!"></div>
      <div className="mr-[5px] [animation-delay:-0.16s]!"></div>
      <div className="mr-0"></div>
    </div>
  );
};

export default Loading;
