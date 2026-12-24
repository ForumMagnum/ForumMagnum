import React, { useRef, useState } from 'react';
import dynamic from 'next/dynamic';

const CodeBlockMenu = dynamic(() => import('./codeBlockTools').then(mod => mod.CodeBlockMenu), { ssr: false });

const getLanguageFromClassName = (className: string): string => {
  const match = className.match(/\blanguage-([a-z0-9_-]+)\b/i);
  return match ? match[1] : '';
};

const getLanguageFromClassNames = (classNames: string[]): string => {
  for (const className of classNames) {
    const language = getLanguageFromClassName(className);
    if (language) {
      return language;
    }
  }
  return '';
};

const getCodeBlockLanguage = (
  attribs: Record<string, any>,
  classNames: string[],
): string => {
  return (
    attribs['data-language'] ||
    attribs['data-highlight-language'] ||
    getLanguageFromClassNames(classNames) ||
    ''
  );
};

const ContentCodeBlockWithMenu = ({
  attribs,
  classNames,
  children,
}: {
  attribs: Record<string, any>;
  classNames: string[];
  children: React.ReactNode;
}) => {
  const [isShown, setShown] = useState(false);
  const codeBlockRef = useRef<HTMLSpanElement | null>(null);
  const language = getCodeBlockLanguage(attribs, classNames);

  const originalOnMouseEnter = attribs.onMouseEnter;
  const originalOnMouseLeave = attribs.onMouseLeave;

  const handleMouseEnter = (event: React.MouseEvent<HTMLPreElement>) => {
    setShown(true);
    originalOnMouseEnter?.(event);
  };

  const handleMouseLeave = (event: React.MouseEvent<HTMLPreElement>) => {
    setShown(false);
    originalOnMouseLeave?.(event);
  };

  const getCodeText = () => {
    const node = codeBlockRef.current;
    if (!node) {
      return '';
    }
    return node.innerText || node.textContent || '';
  };

  return (
    <pre
      {...attribs}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <span ref={codeBlockRef}>
        {children}
      </span>
      <CodeBlockMenu isShown={isShown} language={language} getCodeText={getCodeText} />
    </pre>
  );
};

export default ContentCodeBlockWithMenu;
