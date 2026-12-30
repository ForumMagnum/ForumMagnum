import React, { useEffect, useState } from 'react';
import { getEnvKeystrokeText } from '@/lib/vendor/ckeditor5-util/keyboard';
import classNames from 'classnames';

const KeystrokeDisplay = ({
  keystroke,
  withMargin = false,
  activeContext = false,
}: {
  keystroke: string;
  withMargin?: boolean;
  activeContext?: boolean;
}) => {
  // Mac glyphs come from navigator.userAgent; show raw text until mounted to avoid a hydration mismatch
  const [envReady, setEnvReady] = useState(false);
  useEffect(() => setEnvReady(true), []);

  return (
    <span
      className={classNames(
        // minWidth (not width): labels after chips line up at KEYSTROKE_GUTTER, longer keystrokes grow
        "KeystrokeDisplay-root inline-flex h-[18px] min-w-8 shrink-0 items-center justify-center rounded-sm border px-1 py-0 font-sans text-[10px] whitespace-nowrap",
        activeContext ? "border-error-dark bg-error-dark text-error-contrast-text" : "border-grey-300 bg-grey-100 text-grey-600",
        withMargin && "ml-2",
      )}
    >
      {envReady ? getEnvKeystrokeText(keystroke) : keystroke}
    </span>
  );
};

export default KeystrokeDisplay;
