/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */
import classNames from 'classnames';

import React, { type JSX } from 'react';


import {HTMLInputTypeAttribute} from 'react';

type Props = Readonly<{
  'data-test-id'?: string;
  label: string;
  onChange: (val: string) => void;
  placeholder?: string;
  value: string;
  type?: HTMLInputTypeAttribute;
}>;

export default function TextInput({
  label,
  value,
  onChange,
  placeholder = '',
  'data-test-id': dataTestId,
  type = 'text',
}: Props): JSX.Element {
  return (
    <div className="mb-2.5 flex flex-row items-center">
      <label className="flex flex-1 text-grey-680">{label}</label>
      <input
        type={type}
        className={classNames(
          "flex min-w-0 flex-2 rounded-[5px] border border-grey-550 px-2.5 py-[7px] text-[16px]",
          // We have a global style that sets border: 0 on `input:focus`, which causes annoying layout shifts
          "focus:border focus:border-grey-550",
        )}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
        }}
        data-test-id={dataTestId}
      />
    </div>
  );
}
