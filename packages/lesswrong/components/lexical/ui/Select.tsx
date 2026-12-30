/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import React, { type JSX } from 'react';


import classNames from 'classnames';

type SelectIntrinsicProps = JSX.IntrinsicElements['select'];
interface SelectProps extends SelectIntrinsicProps {
  label: string;
}

export default function Select({
  children,
  label,
  className,
  ...other
}: SelectProps): JSX.Element {
  return (
    <div className="mb-2.5 flex flex-row items-center">
      <label className="-mt-[1em] flex flex-1 text-grey-680">
        {label}
      </label>
      <select {...other} className={classNames(
        "z-1 m-0 max-w-[290px] min-w-40 cursor-pointer appearance-none rounded-[0.25em] border border-grey-800 bg-transparent bg-[linear-gradient(to_bottom,var(--lw-background-color-panel-default)_0%,var(--lw-color-grey-250)_100%)] px-[0.5em] py-[0.25em] [font-family:inherit] text-[1rem] leading-[1.4] outline-none",
        className,
      )}>
        {children}
      </select>
    </div>
  );
}
