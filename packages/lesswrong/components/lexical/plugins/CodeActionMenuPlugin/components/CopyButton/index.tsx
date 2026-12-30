/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */
import React, {useState} from 'react';
import { ClipboardIcon } from '../../../../icons/ClipboardIcon';
import { SuccessIcon } from '../../../../icons/SuccessIcon';

import {useDebounce} from '../../utils';

interface Props {
  getCodeText: () => string;
  menuItemClassName?: string;
}

export function CopyButton({getCodeText, menuItemClassName}: Props) {
  const [isCopyCompleted, setCopyCompleted] = useState<boolean>(false);

  const removeSuccessIcon = useDebounce(() => {
    setCopyCompleted(false);
  }, 1000);

  async function handleClick(e: React.MouseEvent<HTMLButtonElement>): Promise<void> {
    e.preventDefault();
    e.stopPropagation();
    const content = getCodeText();

    try {
      await navigator.clipboard.writeText(content);
      setCopyCompleted(true);
      removeSuccessIcon();
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Failed to copy: ', err);
    }
  }

  return (
    <button type="button" className={menuItemClassName} onClick={handleClick} aria-label="copy">
      {isCopyCompleted ? (
        <SuccessIcon className="flex size-[18px] opacity-60" />
      ) : (
        <ClipboardIcon className="flex size-[18px] opacity-60" />
      )}
    </button>
  );
}
