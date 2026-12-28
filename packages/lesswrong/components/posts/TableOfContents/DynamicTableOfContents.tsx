import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EditorContents } from '../../editor/Editor';
import { useDynamicTableOfContents } from '../../hooks/useDynamicTableOfContents';
import TableOfContents from "./TableOfContents";
import MultiToCLayout, { HOVER_CLASSNAME } from "./MultiToCLayout";
import { DynamicTableOfContentsContext } from '@/components/common/sharedContexts';
import type { ToCData, ToCSection } from '@/lib/tableOfContents';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useDebouncedCallback } from '@/components/hooks/useDebouncedCallback';
import { breakpoints } from '@/lib/breakpoints';
import { getClassName } from '@/lib/jssStyles';
import type { LexicalContentEditableStyles } from '@/components/lexical/ui/contentEditableStyles';
import type { ToCColumnStyles } from '@/components/posts/TableOfContents/ToCColumn';

const tocGapClass = getClassName<ToCColumnStyles>("ToCColumn", "gap1");
const tocClass = getClassName<ToCColumnStyles>("ToCColumn", "toc");
const tocScrollerClass = getClassName<ToCColumnStyles>("ToCColumn", "stickyBlockScroller");

const TOC_REFRESH_DEBOUNCE_MS = 300;

const EMPTY_TOC_DATA: ToCData = {
  html: null,
  sections: [],
};

const EDITOR_TOC_SCROLLER_CLASS_NAME = 'EditorToCStickyBlockScroller';

const editorStyles = defineStyles("DynamicTableOfContents", (theme: ThemeType) => ({
  editorLayout: {
    // Hover-to-reveal ToC — match published page behavior (MultiToCLayout.root)
    [`&:has(.${tocGapClass}:hover) .${HOVER_CLASSNAME}, &:has(.${tocClass}:hover) .${HOVER_CLASSNAME}`]: {
      opacity: 1,
    },
    // Match the published post page grid (MultiToCLayout) centering,
    // using the sidenote column space for the editor settings sidebar
    [`& .${getClassName<ToCColumnStyles>("ToCColumn", "tocActivated")}`]: {
      gridTemplateColumns: `
        0px
        minmax(200px, 270px)
        minmax(35px, 0.5fr)
        minmax(min-content, 720px)
        minmax(10px, 30px)
        minmax(280px, 320px)
        minmax(0px, 0.5fr)
        0px
      `,
      // At md breakpoint, collapse the sidebar column (same as sidenotes)
      [breakpoints.down('md')]: {
        gridTemplateColumns: `
          0px
          minmax(200px, 270px)
          minmax(35px, 0.5fr)
          minmax(min-content, 720px)
          minmax(10px, 30px)
          0px
          minmax(0px, 0.5fr)
          0px
        `,
      },
      [breakpoints.down('sm')]: {
        gridTemplateColumns: `
          0px
          0px
          1fr
          minmax(0, 720px)
          minmax(5px, 1fr)
          0px
          0px
          0px
        `,
      },
    },
    [`& .${getClassName<ToCColumnStyles>("ToCColumn", "rhs")}`]: {
      justifySelf: 'end',
      width: '100%',
      maxWidth: 320,
      [breakpoints.down('md')]: {
        display: 'none',
      },
    },
    [`& .${tocClass}`]: {
      marginTop: -50,
    },
    '& #editor-settings-portal': {
      width: '100%',
      maxWidth: 320,
      minHeight: 1,
    },
    [`& .${tocScrollerClass}`]: {
      top: 0,
      height: 'calc(100vh - 12px)',
      transition: 'top 0.2s ease-in-out, height 0.2s ease-in-out',
      // Account for the fixed mobile bottom bar (56px) below lg
      [breakpoints.down('md')]: {
        height: 'calc(100vh - 56px - 12px)',
      },
    },
    [`& .${getClassName<ToCColumnStyles>("ToCColumn", "stickyBlock")}`]: {
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      paddingTop: 0,
      paddingBottom: 0,
    },
    [`& .${EDITOR_TOC_SCROLLER_CLASS_NAME}`]: {
      top: 0,
      height: 'calc(100vh - 12px)',
      [breakpoints.down('md')]: {
        height: 'calc(100vh - 56px - 12px)',
      },
    },
  },
  '@global': {
    [`body:has(.headroom--pinned) .${EDITOR_TOC_SCROLLER_CLASS_NAME}, body:has(.headroom--unfixed) .${EDITOR_TOC_SCROLLER_CLASS_NAME}`]: {
      top: 'var(--header-height)',
      height: 'calc(100vh - var(--header-height) - 12px)',
      [breakpoints.down('md')]: {
        height: 'calc(100vh - var(--header-height) - 56px - 12px)',
      },
    },
  },
}));

/**
 * Syncs anchor IDs from extracted ToC sections onto the live editor DOM headings.
 *
 * The extractTableOfContents function generates anchor IDs from heading text but only
 * applies them to a temporary DOM used for parsing. The live editor headings need these
 * IDs for FixedPositionToC to measure their positions and render proportionally.
 *
 * Scoped to `.ck-editor__editable` to avoid picking up headings from other parts of the
 * page (e.g. moderation warnings rendered above the editor).
 */
function isTocEligibleHeading(heading: Element): boolean {
  return !heading.closest('.spoilers, .spoiler, .detailsBlockContent, pre, code');
}

function syncHeadingIdsToEditorDom(sections: ToCSection[]) {
  const editorContent = (
    document.querySelector('#postContent .ck-editor__editable')
    ?? document.querySelector(`#postContent .${getClassName<LexicalContentEditableStyles>("LexicalContentEditable", "root")}`)
    ?? document.querySelector('#postContent [contenteditable="true"]')
  );
  if (!editorContent) return;

  const headings = Array.from(editorContent.querySelectorAll('h1, h2, h3, h4'))
    .filter(isTocEligibleHeading);
  const contentSections = sections.filter(s => s.title && !s.divider && !s.answer);

  headings.forEach((heading, idx) => {
    if (idx < contentSections.length) {
      heading.id = contentSections[idx].anchor;
    }
  });
}

export const DynamicTableOfContents = ({title, rightColumnChildren, children}: {
  title?: string,
  rightColumnChildren?: React.ReactNode,
  children: React.ReactNode,
}) => {
  const classes = useStyles(editorStyles);
  const [latestHtml, setLatestHtml] = useState<string | null>(null);
  useEffect(() => {
    const scroller = document.querySelector<HTMLElement>(`.${tocScrollerClass}`);
    if (!scroller) return;
    scroller.classList.add(EDITOR_TOC_SCROLLER_CLASS_NAME);
    return () => scroller.classList.remove(EDITOR_TOC_SCROLLER_CLASS_NAME);
  }, []);

  const sectionData = useDynamicTableOfContents({
    html: latestHtml,
    post: null,
    answers: [],
  });
  const resolvedSectionData = useMemo(() => sectionData ?? EMPTY_TOC_DATA, [sectionData]);

  // Sync heading IDs to the live editor DOM so FixedPositionToC can measure positions
  useEffect(() => {
    if (!resolvedSectionData.sections.length) return;
    syncHeadingIdsToEditorDom(resolvedSectionData.sections);
  }, [resolvedSectionData]);

  // Debounce TOC refreshes so that typing in the editor doesn't recompute the
  // ToC (parse-document + extract-sections + re-render every row) on every
  // keystroke. The first call passes through immediately so the initial ToC
  // for a loaded post shows up without a delay.
  const hasInitializedToc = useRef(false);
  const flushTocHtml = useDebouncedCallback((html: string) => {
    setLatestHtml(html);
  }, {
    rateLimitMs: TOC_REFRESH_DEBOUNCE_MS,
    callOnLeadingEdge: false,
    onUnmount: "cancelPending",
    allowExplicitCallAfterUnmount: false,
  });
  const setToc = useCallback((document: EditorContents) => {
    // TODO handle markdown and everything else
    if (document.type !== 'ckEditorMarkup' && document.type !== 'lexical') return;
    if (!hasInitializedToc.current) {
      hasInitializedToc.current = true;
      setLatestHtml(document.value);
      return;
    }
    flushTocHtml(document.value);
  }, [flushTocHtml]);

  const context = useMemo(() => ({setToc: setToc}), [setToc]);

  const displayedTitle = title || (resolvedSectionData.sections.length > 0 ? "Table of Contents" : "")

  const tableOfContents = <TableOfContents
    sectionData={resolvedSectionData}
    title={displayedTitle}
    fixedPositionToc={true}
  />;

  return <div className={classes.editorLayout}>
    <DynamicTableOfContentsContext.Provider value={context}>
      <MultiToCLayout
        segments={[{
          toc: tableOfContents,
          centralColumn: <div id="postContent">{children}</div>,
          rightColumn: rightColumnChildren,
        }]}
        tocRowMap={[0]}
        tocContext="post"
      />
    </DynamicTableOfContentsContext.Provider>
  </div>;
}

export default DynamicTableOfContents;
