/**
 * The parts of code blocks that use Lexical's code package and Prism, which are
 * large. They're only loaded for content that has code blocks, and without holding
 * up the content. They're in the same file because otherwise, the bundler puts a
 * copy of Lexical's code package in the JS of each.
 */

// This sets the global `Prism` that codeHighlighting uses, and adds the languages
import '@lexical/code';

import React, { useEffect, type RefObject } from 'react';
import { getHighlights, highlightCodeElement, updateHighlightContext, removeHighlightContext, codeHighlightStyles } from '@/lib/codeHighlighting';
import { CodeActionMenu } from '../lexical/plugins/CodeActionMenuPlugin/CodeActionMenu';
import { CopyButton } from '../lexical/plugins/CodeActionMenuPlugin/components/CopyButton';
import { useStyles } from '../hooks/useStyles';

const menuPosition = { top: '0', right: '8px' };

export const CodeBlockMenu = ({ isShown, language, getCodeText }: {
  isShown: boolean;
  language: string;
  getCodeText: () => string;
}) => {
  return <CodeActionMenu
    isShown={isShown}
    language={language}
    position={menuPosition}
    renderMenuItems={(menuItemClassName) => (
      <CopyButton getCodeText={getCodeText} menuItemClassName={menuItemClassName} />
    )}
  />;
};

let nextContentContextId = 0;

/**
 * Applies syntax highlighting to the code blocks in `bodyRef`, using the CSS
 * Custom Highlights API. Doesn't render anything.
 */
export const CodeBlockHighlighting = ({ bodyRef, html }: {
  bodyRef: RefObject<HTMLDivElement|null>;
  html: string;
}) => {
  useStyles(codeHighlightStyles);

  useEffect(() => {
    const container = bodyRef.current;
    if (!container || !getHighlights()) return;

    const codeBlocks = container.querySelectorAll<HTMLElement>('pre.code-block, code.code-block');
    if (codeBlocks.length === 0) {
      return;
    }

    const contextId = `content-${nextContentContextId++}`;
    const rangesByGroup = new Map<string, Range[]>();
    codeBlocks.forEach((block) => {
      const language =
        block.getAttribute('data-language') ||
        block.getAttribute('data-highlight-language') ||
        block.className.match(/\blanguage-([a-z0-9_-]+)\b/i)?.[1] ||
        undefined;
      highlightCodeElement(block, language, rangesByGroup);
    });
    updateHighlightContext(contextId, rangesByGroup);

    return () => {
      removeHighlightContext(contextId);
    };
  }, [bodyRef, html]);

  return null;
};
