import { safeForDarkMode } from '@/components/hooks/defineStyles';
import React, { type JSX } from 'react';

import { getLanguageFriendlyName, normalizeCodeLang } from '@lexical/code';
import classNames from 'classnames';

export interface CodeActionMenuPosition {
  top: string;
  right: string;
}

interface CodeActionMenuProps {
  isShown: boolean;
  language: string;
  position: CodeActionMenuPosition;
  renderMenuItems: (menuItemClassName: string) => React.ReactNode;
}

export const CodeActionMenu = ({
  isShown,
  language,
  position,
  renderMenuItems,
}: CodeActionMenuProps): JSX.Element | null => {
  const normalizedLang = normalizeCodeLang(language);
  const codeFriendlyName = getLanguageFriendlyName(normalizedLang || language);

  if (!isShown) {
    return null;
  }

  return (
    <div
      className="code-action-menu-container absolute flex h-[35.8px] flex-row items-center text-[10px] text-grey-alpha/50 select-none"
      style={{ ...position }}
    >
      <div className="mr-1">{codeFriendlyName}</div>
      {renderMenuItems(classNames(
        "flex shrink-0 cursor-pointer items-center rounded-[4px] border border-transparent bg-transparent p-1 text-grey-alpha/50 uppercase hover:border-grey-alpha/30 hover:opacity-90 active:border-grey-alpha/45 [&_i.format]:flex [&_i.format]:size-4 [&_i.format]:bg-contain [&_i.format]:text-grey-alpha/50 [&_i.format]:opacity-60",
        safeForDarkMode("active:bg-[#dfe8fa]"),
      ))}
    </div>
  );
};
