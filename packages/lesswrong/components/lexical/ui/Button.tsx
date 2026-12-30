/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import React, { type JSX } from 'react';


import {ReactNode} from 'react';

import classNames from 'classnames';

export default function Button({
  'data-test-id': dataTestId,
  children,
  className,
  onClick,
  disabled,
  small,
  title,
}: {
  'data-test-id'?: string;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  onClick: () => void;
  small?: boolean;
  title?: string;
}): JSX.Element {
  return (
    <button
      disabled={disabled}
      className={classNames(
        "rounded-[5px] border-none bg-grey-200",
        small ? "px-2.5 py-[5px] text-[13px]" : "px-[15px] py-2.5 text-[14px]",
        disabled ? "cursor-not-allowed hover:bg-grey-200" : "cursor-pointer hover:bg-grey-300",
        className,
      )}
      onClick={onClick}
      title={title}
      aria-label={title}
      {...(dataTestId && {'data-test-id': dataTestId})}>
      {children}
    </button>
  );
}
