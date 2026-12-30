/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import React, { type JSX } from 'react';

import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext';

import {useCallback, useState} from 'react';
import {ErrorBoundary} from 'react-error-boundary';

import Button from '../ui/Button';
import KatexRenderer from './KatexRenderer';

const DEFAULT_ROW_CLASSES = "my-2.5 flex flex-row justify-between overflow-hidden";
const CENTER_ROW_CLASSES = "my-2.5 flex flex-row justify-center overflow-hidden";

type Props = {
  initialEquation?: string;
  onConfirm: (equation: string, inline: boolean) => void;
};

export default function KatexEquationAlterer({
  onConfirm,
  initialEquation = '',
}: Props): JSX.Element {
  const [editor] = useLexicalComposerContext();
  const [equation, setEquation] = useState<string>(initialEquation);
  const [inline, setInline] = useState<boolean>(true);

  const onClick = useCallback(() => {
    onConfirm(equation, inline);
  }, [onConfirm, equation, inline]);

  const onCheckboxChange = useCallback(() => {
    setInline(!inline);
  }, [setInline, inline]);

  return (
    <>
      <div className={DEFAULT_ROW_CLASSES}>
        {'Inline '}
        <input type="checkbox" checked={inline} onChange={onCheckboxChange} />
      </div>
      <div className={DEFAULT_ROW_CLASSES}>Equation </div>
      <div className={CENTER_ROW_CLASSES}>
        {inline ? (
          <input
            onChange={(event) => {
              setEquation(event.target.value);
            }}
            value={equation}
            className="w-full resize-none p-[7px]"
          />
        ) : (
          <textarea
            onChange={(event) => {
              setEquation(event.target.value);
            }}
            value={equation}
            className="w-full resize-none p-[7px]"
          />
        )}
      </div>
      <div className={DEFAULT_ROW_CLASSES}>Visualization </div>
      <div className={CENTER_ROW_CLASSES}>
        <ErrorBoundary onError={(e) => editor._onError(e as Error)} fallback={null}>
          <KatexRenderer
            equation={equation}
            inline={false}
            onDoubleClick={() => null}
          />
        </ErrorBoundary>
      </div>
      <div className="mt-5 mb-0 flex flex-row justify-end overflow-hidden">
        <Button onClick={onClick}>Confirm</Button>
      </div>
    </>
  );
}
