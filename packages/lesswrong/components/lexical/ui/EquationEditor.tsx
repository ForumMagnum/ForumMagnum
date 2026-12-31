/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import React, { type JSX, type Ref, type RefObject } from 'react';

import {isHTMLElement} from 'lexical';
import {ChangeEvent, forwardRef} from 'react';

type BaseEquationEditorProps = {
  equation: string;
  inline: boolean;
  setEquation: (equation: string) => void;
};

function EquationEditor(
  {equation, setEquation, inline}: BaseEquationEditorProps,
  forwardedRef: Ref<HTMLInputElement | HTMLTextAreaElement>,
): JSX.Element {
  const onChange = (event: ChangeEvent) => {
    setEquation((event.target as HTMLInputElement).value);
  };

  return inline && isHTMLElement(forwardedRef) ? (
    <span className="bg-grey-200">
      <span className="text-left text-grey-410">$</span>
      <input
        className="m-0 resize-none border-none bg-inherit p-0 text-[light-dark(#8421a2,#c77dff)] outline-none"
        value={equation}
        onChange={onChange}
        autoFocus={true}
        ref={forwardedRef as RefObject<HTMLInputElement>}
      />
      <span className="text-left text-grey-410">$</span>
    </span>
  ) : (
    <div className="bg-grey-200">
      <span className="text-left text-grey-410">{'$$\n'}</span>
      <textarea
        className="m-0 w-full resize-none border-none bg-inherit p-0 text-[light-dark(#8421a2,#c77dff)] outline-none"
        value={equation}
        onChange={onChange}
        ref={forwardedRef as RefObject<HTMLTextAreaElement>}
      />
      <span className="text-left text-grey-410">{'\n$$'}</span>
    </div>
  );
}

export default forwardRef(EquationEditor);
