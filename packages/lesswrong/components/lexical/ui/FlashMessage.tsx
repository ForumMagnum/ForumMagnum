/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import React, { type JSX } from 'react';


import {ReactNode} from 'react';
import {createPortal} from 'react-dom';

export interface FlashMessageProps {
  children: ReactNode;
}

export default function FlashMessage({
  children,
}: FlashMessageProps): JSX.Element {
  return createPortal(
    <div className="pointer-events-none fixed inset-0 flex items-center justify-center" role="dialog">
      <p className="rounded-[1em] bg-grey-alpha/80 px-[1.5em] py-[0.5em] text-[1.5rem] text-always-white" role="alert">
        {children}
      </p>
    </div>,
    document.body,
  );
}
