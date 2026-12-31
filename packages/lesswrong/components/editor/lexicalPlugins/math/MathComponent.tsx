"use client";
import { useEffect, useRef } from "react";
import classNames from 'classnames';
import { HorizScrollBlock } from '@/components/contents/HorizScrollBlock';
import { renderEquation } from "./loadMathJax";

export default function MathComponent({ equation, inline }: {
  equation: string;
  inline: boolean;
  nodeKey: string;
}): React.ReactElement {
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!equation.trim()) {
      container.textContent = inline ? '' : 'Equation';
      return;
    }

    // Keep the previous preview visible while typesetting. A slow render must
    // not overwrite a newer equation, or an equation restored by Escape.
    let active = true;
    const rendered = document.createElement('span');
    void renderEquation(equation, rendered, !inline).then(() => {
      if (active) container.replaceChildren(...rendered.childNodes);
    });
    return () => { active = false; };
  }, [equation, inline]);

  const preview = (
    <span
      ref={containerRef}
      className={classNames(
        "math-preview min-h-[1em] min-w-2 select-none [&_mjx-merror]:bg-transparent [&_mjx-merror]:text-error-light",
        inline ? "math-inline inline-block" : "math-display block text-center",
        !inline && !equation.trim() && "text-dim",
      )}
    />
  );

  if (inline) {
    return preview;
  }

  // Display equations that are too wide get horizontal scrolling. This wrapper
  // is present even when the equation fits, because the preview's contents are
  // written imperatively and would be lost if the span were remounted.
  return (
    <HorizScrollBlock
      // The vertical margin goes outside the scrolling area, so that it collapses
      // with the margins of adjacent blocks.
      className="mx-0 my-[1em]"
      // Undo HorizScrollBlock's expanded touch target, which assumes it's wrapping
      // a block whose margins it can absorb.
      contentsClassName="my-0! pt-0! pb-0!"
    >
      {preview}
    </HorizScrollBlock>
  );
}
