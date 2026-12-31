/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */
import React, { type JSX } from 'react';

import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext';
import {DraggableBlockPlugin_EXPERIMENTAL} from '@lexical/react/LexicalDraggableBlockPlugin';
import {useCallback, useEffect, useRef, useState} from 'react';

import classNames from 'classnames';
import { DraggableBlockMenuIcon } from '../../icons/DraggableBlockMenuIcon';
import { PlusIcon } from '../../icons/PlusIcon';
import { useInsertClaim } from '../../embeds/ElicitEmbed/ClaimsPlugin';
import BlockInsertToolbarPlugin from './BlockInsertToolbar';

const BLOCK_MENU_CLASS = 'draggable-block-menu';
const BLOCK_INSERT_TOOLBAR_CLASS = 'block-insert-toolbar';

function isOnMenu(element: HTMLElement): boolean {
  return !!(
    element.closest(`.${BLOCK_MENU_CLASS}`) ||
    element.closest(`.${BLOCK_INSERT_TOOLBAR_CLASS}`)
  );
}

export default function DraggableBlockPlugin({
  anchorElem = document.body,
}: {
  anchorElem?: HTMLElement;
}): JSX.Element {
  const [editor] = useLexicalComposerContext();
  const menuRef = useRef<HTMLDivElement>(null);
  const targetLineRef = useRef<HTMLDivElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const [draggableElement, setDraggableElement] = useState<HTMLElement | null>(
    null,
  );
  const [isToolbarOpen, setIsToolbarOpen] = useState(false);

  const insertClaim = useInsertClaim();

  const handleClose = useCallback(() => {
    setIsToolbarOpen(false);
  }, []);

  // Close toolbar when hovered block changes, but only if the toolbar isn't
  // currently open (when the toolbar is open, isOnMenu prevents the library
  // from changing draggableElement, but guard against edge cases).
  const isToolbarOpenRef = useRef(false);
  isToolbarOpenRef.current = isToolbarOpen;
  useEffect(() => {
    if (!isToolbarOpenRef.current) {
      setIsToolbarOpen(false);
    }
  }, [draggableElement]);

  function toggleToolbar(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsToolbarOpen((prev) => !prev);
  }

  return (
    <>
      {/* eslint-disable-next-line react/jsx-pascal-case */}
      <DraggableBlockPlugin_EXPERIMENTAL
        anchorElem={anchorElem}
        menuRef={menuRef}
        targetLineRef={targetLineRef}
        menuComponent={
          <div ref={menuRef} className={classNames(
            "draggable-block-menu absolute -top-0.5 flex cursor-grab items-center gap-0.5 rounded-[4px] px-px py-0.5 opacity-0 [will-change:transform,opacity] [transition:transform_140ms_ease-in-out,opacity_160ms_ease-in-out] after:absolute after:-inset-y-2 after:-right-1 after:w-2 active:cursor-grabbing",
            // The editor div (anchorElem) is shifted 50px left via negative margin to
            // extend its hit zone into the gutter. Adjust from -42 to 8 (-42 + 50) so
            // the menu appears at the same visual position.
            "left-2",
          )}>
            <button
              ref={addButtonRef}
              type="button"
              title="Click to insert custom element"
              className="inline-flex cursor-pointer items-center justify-center border-none bg-transparent p-0"
              onClick={toggleToolbar}>
              <PlusIcon className="size-4 opacity-30" />
            </button>
            <div className="flex items-center justify-center hover:bg-grey-200">
              <DraggableBlockMenuIcon className="size-4 opacity-30" />
            </div>
          </div>
        }
        targetLineComponent={
          <div ref={targetLineRef} className="pointer-events-none absolute top-0 left-0 h-1 bg-[color:deepskyblue] opacity-0 will-change-transform" />
        }
        isOnMenu={isOnMenu}
        onElementChanged={setDraggableElement}
      />
      {isToolbarOpen && addButtonRef.current && (
        <BlockInsertToolbarPlugin
          editor={editor}
          anchorElem={anchorElem}
          buttonElem={addButtonRef.current}
          onClose={handleClose}
          insertClaim={insertClaim}
        />
      )}
    </>
  );
}
