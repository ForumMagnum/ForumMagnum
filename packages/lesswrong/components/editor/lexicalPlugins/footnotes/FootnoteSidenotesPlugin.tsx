import React, { memo, useEffect, useState } from 'react';
import classNames from 'classnames';
import { mergeRegister } from '@lexical/utils';
import { $getNearestNodeFromDOMNode, type LexicalEditor } from 'lexical';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { ContentStyleType } from '@/components/common/ContentStylesValues';
import ContentStyles from '@/components/common/ContentStyles';
import { ContentItemBody } from '@/components/contents/ContentItemBody';
import { SideItem, useHasSideItemsSidebar } from '@/components/contents/SideItems';
import {
  FOOTNOTE_ATTRIBUTES,
  FOOTNOTE_CLASSES,
} from './constants';
import {
  FootnoteAncestorsContext,
  FOOTNOTE_PREVIEW_SIDENOTE_CLASSES,
  FOOTNOTE_PREVIEW_SIDENOTE_HOVER_CLASSES,
  FOOTNOTE_PREVIEW_SIDENOTE_INDEX_CLASSES,
  FOOTNOTE_PREVIEW_SIDENOTE_CONTENT_CLASSES,
  FOOTNOTE_PREVIEW_OVERFLOW_FADE_CLASSES,
} from '@/components/linkPreview/FootnotePreview';
import { useIsAboveBreakpoint } from '@/components/hooks/useScreenWidth';
import { $isLLMContentBlockNode } from '../llmContentOutput/LLMContentBlockNode';

type LexicalFootnoteSidenote = {
  key: string,
  anchorEl: HTMLElement,
  footnoteHref: string,
  footnoteHTML: string,
  footnoteIndex: string|null,
};

function isInteractiveClickTarget(target: EventTarget|null): boolean {
  return target instanceof Element
    && !!target.closest('a, button, input, textarea, select, [role="button"]');
}

function scrollToFootnote(footnoteHref: string): void {
  if (!footnoteHref.startsWith('#')) {
    return;
  }
  const footnoteElement = document.getElementById(footnoteHref.slice(1));
  if (footnoteElement) {
    footnoteElement.scrollIntoView({ behavior: 'smooth' });
  }
}

function isFootnoteContentsNonempty(footnoteContentsElement: Element): boolean {
  return !!Array.from(footnoteContentsElement.querySelectorAll('p, li'))
    .reduce((acc, p) => acc + p.textContent, '')
    .trim();
}

function getFootnoteContentElement(rootElement: HTMLElement, footnoteId: string): HTMLElement|null {
  const footnoteElement = rootElement.ownerDocument.getElementById(`fn${footnoteId}`);
  if (!(footnoteElement instanceof HTMLElement) || !rootElement.contains(footnoteElement)) {
    return null;
  }
  const footnoteContentElement = footnoteElement.querySelector(`.${FOOTNOTE_CLASSES.footnoteContent}`);
  return footnoteContentElement instanceof HTMLElement ? footnoteContentElement : null;
}

function $getLLMContentBlockModelName(blockElement: Element): string {
  const node = $getNearestNodeFromDOMNode(blockElement);
  if (!$isLLMContentBlockNode(node)) {
    throw new Error('LLM content block element is not backed by an LLMContentBlockNode');
  }
  return node.getModelName();
}

// In the editor DOM, LLM content blocks have a model-name <input> that's only
// styled inside the editor, and no data-model-name. Convert them to the
// exported shape so the sidenote shows the same label as the post page.
function getSidenoteHTML(editor: LexicalEditor, footnoteContentElement: HTMLElement): string {
  const clone = footnoteContentElement.cloneNode(true);
  if (!(clone instanceof HTMLElement)) {
    throw new Error('Cloned footnote content is not an HTMLElement');
  }
  const liveBlocks = Array.from(footnoteContentElement.querySelectorAll('.llm-content-block'));
  const clonedBlocks = Array.from(clone.querySelectorAll('.llm-content-block'));
  const modelNames = editor.read(() => liveBlocks.map($getLLMContentBlockModelName));
  clonedBlocks.forEach((block, i) => block.setAttribute('data-model-name', modelNames[i]));
  clone.querySelectorAll('.llm-content-block-header').forEach((header) => header.remove());
  clone.querySelectorAll('[contenteditable]').forEach((element) => element.removeAttribute('contenteditable'));
  return clone.outerHTML;
}

function collectSidenotes(editor: LexicalEditor, rootElement: HTMLElement): LexicalFootnoteSidenote[] {
  const references = Array.from(rootElement.querySelectorAll<HTMLElement>(
    `.${FOOTNOTE_CLASSES.footnoteReference}[${FOOTNOTE_ATTRIBUTES.footnoteId}]`
  ));
  return references.flatMap((referenceEl, index) => {
    const footnoteId = referenceEl.getAttribute(FOOTNOTE_ATTRIBUTES.footnoteId);
    if (!footnoteId) {
      return [];
    }
    const footnoteContentElement = getFootnoteContentElement(rootElement, footnoteId);
    if (!footnoteContentElement || !isFootnoteContentsNonempty(footnoteContentElement)) {
      return [];
    }
    return [{
      key: `${footnoteId}:${index}`,
      anchorEl: referenceEl,
      footnoteHref: `#fn${footnoteId}`,
      footnoteHTML: getSidenoteHTML(editor, footnoteContentElement),
      footnoteIndex: referenceEl.getAttribute(FOOTNOTE_ATTRIBUTES.footnoteIndex),
    }];
  });
}

function sidenotesAreEqual(
  previous: LexicalFootnoteSidenote[],
  next: LexicalFootnoteSidenote[],
): boolean {
  if (previous.length !== next.length) {
    return false;
  }
  for (let i = 0; i < previous.length; i++) {
    if (
      previous[i].key !== next[i].key ||
      previous[i].anchorEl !== next[i].anchorEl ||
      previous[i].footnoteHref !== next[i].footnoteHref ||
      previous[i].footnoteHTML !== next[i].footnoteHTML ||
      previous[i].footnoteIndex !== next[i].footnoteIndex
    ) {
      return false;
    }
  }
  return true;
}

const LexicalFootnoteSidenoteItem = memo(({
  sidenote,
  contentStyleType,
}: {
  sidenote: LexicalFootnoteSidenote,
  contentStyleType: ContentStyleType,
}) => {
  const [hovered, setHovered] = useState(false);
  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (isInteractiveClickTarget(event.target)) {
      return;
    }
    scrollToFootnote(sidenote.footnoteHref);
  };

  return (
    <SideItem anchorEl={sidenote.anchorEl} options={{offsetTop: -6}}>
      <div
        className={classNames(FOOTNOTE_PREVIEW_SIDENOTE_CLASSES, hovered && FOOTNOTE_PREVIEW_SIDENOTE_HOVER_CLASSES)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={handleClick}
      >
        <FootnoteAncestorsContext.Provider value={[sidenote.footnoteHref]}>
          <ContentStyles contentType={contentStyleType}>
            <span className="flex">
              {sidenote.footnoteIndex && <span className={FOOTNOTE_PREVIEW_SIDENOTE_INDEX_CLASSES}>
                {sidenote.footnoteIndex}.
              </span>}
              <div className={FOOTNOTE_PREVIEW_SIDENOTE_CONTENT_CLASSES}>
                <ContentItemBody dangerouslySetInnerHTML={{__html: sidenote.footnoteHTML}} />
                <div className={FOOTNOTE_PREVIEW_OVERFLOW_FADE_CLASSES} />
              </div>
            </span>
          </ContentStyles>
        </FootnoteAncestorsContext.Provider>
      </div>
    </SideItem>
  );
});

export const FootnoteSidenotesPlugin = ({
  contentStyleType = 'postHighlight',
}: {
  contentStyleType?: ContentStyleType,
}) => {
  const [editor] = useLexicalComposerContext();
  const [sidenotes, setSidenotes] = useState<LexicalFootnoteSidenote[]>([]);
  const hasSideItemsSidebar = useHasSideItemsSidebar();
  const screenIsWideEnoughForSidenotes = useIsAboveBreakpoint('lg');
  const shouldShowSidenotes = hasSideItemsSidebar && screenIsWideEnoughForSidenotes;

  useEffect(() => {
    if (!shouldShowSidenotes) {
      setSidenotes((prev) => prev.length ? [] : prev);
      return;
    }

    const refreshFromDom = () => {
      const rootElement = editor.getRootElement();
      if (!rootElement) {
        setSidenotes((prev) => prev.length ? [] : prev);
        return;
      }
      const nextSidenotes = collectSidenotes(editor, rootElement);
      setSidenotes((prev) => sidenotesAreEqual(prev, nextSidenotes) ? prev : nextSidenotes);
    };

    refreshFromDom();
    return mergeRegister(
      editor.registerUpdateListener(() => {
        refreshFromDom();
      }),
      editor.registerRootListener(() => {
        refreshFromDom();
      }),
    );
  }, [editor, shouldShowSidenotes]);

  if (!shouldShowSidenotes) {
    return null;
  }

  return <>
    {sidenotes.map((sidenote) => (
      <LexicalFootnoteSidenoteItem
        key={sidenote.key}
        sidenote={sidenote}
        contentStyleType={contentStyleType}
      />
    ))}
  </>;
};
