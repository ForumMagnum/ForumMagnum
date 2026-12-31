/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import React, { type JSX } from 'react';

import {isDOMNode} from 'lexical';

import {ReactNode, useEffect, useRef} from 'react';
import {createPortal} from 'react-dom';

import ForumIcon from '@/components/common/ForumIcon';

function PortalImpl({
  onClose,
  children,
  title,
  closeOnClickOutside,
}: {
  children: ReactNode;
  closeOnClickOutside: boolean;
  onClose: () => void;
  title: string;
}) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (modalRef.current !== null) {
      modalRef.current.focus();
    }
  }, []);

  useEffect(() => {
    let modalOverlayElement: HTMLElement | null = null;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const clickOutsideHandler = (event: MouseEvent) => {
      const target = event.target;
      if (
        modalRef.current !== null &&
        isDOMNode(target) &&
        !modalRef.current.contains(target) &&
        closeOnClickOutside
      ) {
        onClose();
      }
    };
    const modelElement = modalRef.current;
    if (modelElement !== null) {
      modalOverlayElement = modelElement.parentElement;
      if (modalOverlayElement !== null) {
        modalOverlayElement.addEventListener('click', clickOutsideHandler);
      }
    }

    window.addEventListener('keydown', handler);

    return () => {
      window.removeEventListener('keydown', handler);
      if (modalOverlayElement !== null) {
        modalOverlayElement?.removeEventListener('click', clickOutsideHandler);
      }
    };
  }, [closeOnClickOutside, onClose]);

  return (
    <div className="fixed inset-0 z-100 flex shrink grow-0 flex-col items-center justify-center bg-editor-modal-overlay" role="dialog">
      <div className="relative flex min-h-[100px] min-w-[300px] grow-0 flex-col rounded-[10px] bg-panel-default p-5 shadow-[0_0_20px_0_--alpha(var(--lw-color-grey-alpha)/20%)]" tabIndex={-1} ref={modalRef}>
        <h2 className="m-0 border-b border-grey-310 pb-2.5 text-grey-800">{title}</h2>
        <button
          className="absolute right-5 flex size-6 cursor-pointer items-center justify-center rounded-[20px] border-none bg-grey-200 text-center hover:bg-grey-300"
          aria-label="Close modal"
          type="button"
          onClick={onClose}>
          <ForumIcon icon="Close" className="[--icon-size:20px]" />
        </button>
        <div className="pt-5">{children}</div>
      </div>
    </div>
  );
}

export default function Modal({
  onClose,
  children,
  title,
  closeOnClickOutside = false,
}: {
  children: ReactNode;
  closeOnClickOutside?: boolean;
  onClose: () => void;
  title: string;
}): JSX.Element {
  return createPortal(
    <PortalImpl
      onClose={onClose}
      title={title}
      closeOnClickOutside={closeOnClickOutside}>
      {children}
    </PortalImpl>,
    document.body,
  );
}
