import React, { useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties } from 'react';
import { addNofollowToRel, ContentReplacedSubstringComponentInfo, replacementComponentMap, type ContentItemBodyProps } from './contentBodyUtil';
import * as htmlparser2 from "htmlparser2";
import { type ChildNode as DomHandlerChildNode, Element as DomHandlerElement, Text as DomHandlerText } from 'domhandler';
import pick from 'lodash/pick';
import { MaybeScrollableBlock } from './HorizScrollBlock';
import HoverPreviewLink from '../linkPreview/HoverPreviewLink';
import { getCompressedImageUrl } from '../common/cloudinaryHelpers';
import uniq from 'lodash/uniq';
import { ConditionalVisibilitySettings } from '../editor/conditionalVisibilityBlock/conditionalVisibility';
import ConditionalVisibilityBlockDisplay from '../editor/conditionalVisibilityBlock/ConditionalVisibilityBlockDisplay';
import ElicitBlock from './ElicitBlock';
import { ReviewResultsTableDisplay, type ReviewResultsEntry } from './ReviewResultsTableDisplay';
import { hasCollapsedFootnotes } from '@/lib/betas';
import { CollapsedFootnotes } from './CollapsedFootnotes';
import { WrappedStrawPoll } from './WrappedStrawPoll';
import { HydratedIframeWidget } from './HydratedIframeWidget';
import { IframeWidgetLinkedStateContext, createIframeWidgetLinkedStateGroup } from '@/components/lexical/embeds/IframeWidgetEmbed/iframeWidgetLinkedState';
import { validateUrl } from '@/lib/vulcan-lib/utils';
import { useTracking } from '@/lib/analyticsEvents';
import { useFilteredCurrentUser } from '../common/withUser';
import repeat from 'lodash/repeat';
import { getColorReplacementsCache } from '@/themes/userThemes/darkMode';
import { colorToString, invertColorPreservingHue, parseColor } from '@/themes/colorUtil';
import { useAbstractThemeOptions } from '../themes/useTheme';
import { useStyles } from '../hooks/useStyles';
import { getHighlights, highlightCodeElement, updateHighlightContext, removeHighlightContext, codeHighlightStyles } from '@/lib/codeHighlighting';
import dynamic from 'next/dynamic';
import SpoilerBlock, { containsSpoilerClassName, removeSpoilerClassNames } from './SpoilerBlock';
import { ContentItemBodyContext } from './ContentItemBodyContext';
import { handleMathCopy } from './mathCopyHandler';
import ExcalidrawFontFaces from './ExcalidrawFontFaces';
import { EXCALIDRAW_DIAGRAM_CLASS } from '@/lib/lexical/excalidrawDiagrams';
import classNames from 'classnames';
import { cyrb53 } from '@/lib/utils/cyrb53';
import { justifiedBlockAttribute, justifiedFillAttribute, justifiedLastLineFillProperty, justifiedLeafAttribute, justifiedLineBreakAttribute, justifiedLinesAttribute, justifiedTextAttribute, justifiedTextStyles } from './justifiedText/justifiedTextStyles';
import { useJustifiedLayouts, type JustifiedLayouts } from './justifiedText/useJustifiedLayouts';
import type { LeafPart } from './justifiedText/paragraphLayout';

const ContentCodeBlockWithMenu = dynamic(() => import('./ContentCodeBlockWithMenu'));

type PassedThroughContentItemBodyProps = Pick<ContentItemBodyProps, "description"|"nofollow"|"lazyLoadImages"|"contentStyleType"|"replacedSubstrings"|"idInsertions"> & {
  themeName: UserThemeSetting,
  bodyRef: React.RefObject<HTMLDivElement|null>,
  justifiedText: JustifiedTextProps|null,
}

/** What ContentItemBodyInner needs for rendering justified text. Null if the content isn't justified. */
interface JustifiedTextProps extends JustifiedBlocks {
  classes: ClassesType<(typeof justifiedTextStyles)["styles"]>
  /** Null until the content has been laid out, which can only be done once it's been rendered */
  layouts: JustifiedLayouts|null
}

export const rootTagShouldBeHorizontallyScrollable = (tagName: string, attribs: Record<string, AnyBecauseHard>): boolean => {
  if (['p','div','table','figure'].includes(tagName)) {
    return true;
  } else if (tagName === "span") {
    const classes = (attribs.className ?? "").split(" ");
    return classes.includes("math-tex");
  } else if (tagName === 'mjx-container') {
    return attribs.display === 'true';
  } else {
    return false;
  }
}

type SubstitutionsAttr = Array<{substitutionIndex: number, isSplitContinuation: boolean, invertColors?: boolean}>;

/**
 * Tags which, when they appear as the first thing inside a block, mean that
 * block's contents are laid out as blocks rather than as inline content.
 */
const blockLevelTagNames = new Set([
  "address", "article", "aside", "blockquote", "details", "dialog", "div", "dd",
  "dl", "dt", "fieldset", "figcaption", "figure", "footer", "form", "h1", "h2",
  "h3", "h4", "h5", "h6", "header", "hgroup", "hr", "li", "main", "nav", "ol",
  "p", "pre", "section", "table", "ul",
]);

function isWhitespaceTextNode(node: DomHandlerChildNode): boolean {
  return node.type === htmlparser2.ElementType.Text && node.data.trim() === '';
}

/**
 * Whether all of an element's children are block-level elements (ignoring
 * whitespace-only text between them). Used for spoiler blocks, whose
 * children are revealed one at a time on hover when they're blocks.
 */
function childrenAreBlockLevel(childNodes: DomHandlerChildNode[]): boolean {
  let sawBlock = false;
  for (const child of childNodes) {
    if (isWhitespaceTextNode(child)) continue;
    if (child.type !== htmlparser2.ElementType.Tag) return false;
    if (!blockLevelTagNames.has(child.tagName.toLowerCase())) return false;
    sawBlock = true;
  }
  return sawBlock;
}

/**
 * Block-level tags which we can't put an id-insertion inside of, either because
 * they can't have children at all, or because their content model doesn't allow
 * arbitrary inline content.
 */
const dontDescendIntoTagNames = new Set([
  "hr", "table", "thead", "tbody", "tfoot", "tr",
]);

/**
 * Given the children of an element which is the target of an id-insertion,
 * return the index of the child that the insertion should be moved into, or
 * null if the insertion should just go at the start of this element.
 *
 * Id-insertions (used for side-comment indicators) are inline elements which
 * are inserted at the start of the block they're attached to. If that block's
 * contents are themselves blocks (as in `<li><p>...</p></li>`, which is how
 * list items in posts are usually structured), then inserting an inline element
 * at the start displaces the first block from matching `:first-child`. Content
 * styles use that selector to suppress the top margin of the first paragraph in
 * a block, so the result is a spurious blank line at the start of the list item.
 * Recursing into the first block child instead avoids this (and the anonymous
 * block box that an inline element in a block-formatting context would
 * otherwise generate).
 */
function getIdInsertionDescendIndex(childNodes: DomHandlerChildNode[]): number|null {
  for (let i=0; i<childNodes.length; i++) {
    const child = childNodes[i];
    if (child.type === htmlparser2.ElementType.Text) {
      // Whitespace between tags doesn't count as inline content
      if (child.data.trim() === "") continue;
      return null;
    }
    if (child.type === htmlparser2.ElementType.Comment) {
      continue;
    }
    if (child.type !== htmlparser2.ElementType.Tag) {
      return null;
    }
    const tagName = child.tagName.toLowerCase();
    if (!blockLevelTagNames.has(tagName) || dontDescendIntoTagNames.has(tagName)) {
      return null;
    }
    return i;
  }
  return null;
}

const justifiedBlockTagNames = new Set(["p", "li"]);

/**
 * Tags whose contents are never set as justified text: tables and figures
 * have their own alignment, and code and diagrams aren't prose.
 */
const unjustifiedContainerTagNames = new Set(["table", "figure", "pre", "svg"]);

/** Which parts of some content are set as justified text */
interface JustifiedBlocks {
  /**
   * The blocks that are set as justified text. Blocks which only have inline
   * content are numbered, and we choose where their lines end; the rest are
   * null, and are left to the browser.
   */
  blockIndexes: Map<DomHandlerElement, number|null>
  /** Numbers the text nodes of the numbered blocks */
  leafIndexes: Map<DomHandlerText, number>
  /** Numbers the <br>s of the numbered blocks */
  lineBreakIndexes: Map<DomHandlerElement, number>
  /** Elements in justified blocks whose inline `white-space` style is dropped */
  collapsedWhitespaceElements: Set<DomHandlerElement>
}

const preservedWhitespaceStylePattern = /white-space\s*:\s*(pre|break-spaces)/i;

/** The elements in and including `element` which have an inline style that preserves whitespace */
function findPreservedWhitespaceElements(element: DomHandlerElement): DomHandlerElement[] {
  return htmlparser2.DomUtils.findAll(el => preservedWhitespaceStylePattern.test(el.attribs.style ?? ""), [element]);
}

/**
 * Text pasted from Google Docs has `white-space: pre-wrap` on all of it,
 * which doesn't go with being justified: we lay out lines with collapsed
 * whitespace, and Firefox gives justified lines of it trailing spaces that
 * overflow. It usually makes no difference to the text, in which case we
 * drop it. If there are line breaks or tabs for it to preserve, the block
 * isn't justified.
 */
function hasPreservedLineBreaks(element: DomHandlerElement): boolean {
  return findPreservedWhitespaceElements(element).some(preserved => (
    findTextLeavesAndLineBreaks(preserved.childNodes).some(node => (
      node.type === htmlparser2.ElementType.Text && /[\n\t\r\f]/.test(node.data)
    ))
  ));
}

function findJustifiedBlockElements(nodes: DomHandlerChildNode[]): DomHandlerElement[] {
  return nodes.flatMap(node => {
    if (node.type !== htmlparser2.ElementType.Tag) return [];
    const tagName = node.tagName.toLowerCase();
    if (unjustifiedContainerTagNames.has(tagName)) return [];

    const nestedBlocks = findJustifiedBlockElements(node.childNodes);
    const hasOwnAlignment = /text-align/i.test(node.attribs.style ?? "");
    const isJustified = justifiedBlockTagNames.has(tagName) && !hasOwnAlignment && !hasPreservedLineBreaks(node);
    return isJustified ? [node, ...nestedBlocks] : nestedBlocks;
  });
}

/** The text nodes and <br>s inside a block which are rendered as part of its text */
function findTextLeavesAndLineBreaks(nodes: DomHandlerChildNode[]): Array<DomHandlerText|DomHandlerElement> {
  return nodes.flatMap((node): Array<DomHandlerText|DomHandlerElement> => {
    if (node.type === htmlparser2.ElementType.Text) return [node];
    if (node.type !== htmlparser2.ElementType.Tag) return [];
    const tagName = node.tagName.toLowerCase();
    if (tagName === "br") return [node];
    return tagName === "svg" ? [] : findTextLeavesAndLineBreaks(node.childNodes);
  });
}

function hasOnlyInlineContent(element: DomHandlerElement): boolean {
  return element.childNodes.every(child => (
    child.type !== htmlparser2.ElementType.Tag
    || (!blockLevelTagNames.has(child.tagName.toLowerCase()) && hasOnlyInlineContent(child))
  ));
}

function findJustifiedBlocks(nodes: DomHandlerChildNode[]): JustifiedBlocks {
  const blocks = findJustifiedBlockElements(nodes);
  const inlineBlocks = blocks.filter(hasOnlyInlineContent);
  const inlineBlockIndexes = new Map(inlineBlocks.map((block, i) => [block, i]));
  const leavesAndLineBreaks = inlineBlocks.flatMap(block => findTextLeavesAndLineBreaks(block.childNodes));
  const leaves = leavesAndLineBreaks.filter((node): node is DomHandlerText => node.type === htmlparser2.ElementType.Text);
  const lineBreaks = leavesAndLineBreaks.filter((node): node is DomHandlerElement => node.type === htmlparser2.ElementType.Tag);
  return {
    blockIndexes: new Map(blocks.map(block => [block, inlineBlockIndexes.get(block) ?? null])),
    leafIndexes: new Map(leaves.map((leaf, i) => [leaf, i])),
    lineBreakIndexes: new Map(lineBreaks.map((lineBreak, i) => [lineBreak, i])),
    collapsedWhitespaceElements: new Set(blocks.flatMap(findPreservedWhitespaceElements)),
  };
}

function renderLineFill(width: number): React.ReactNode {
  return <span key="lineFill" {...{[justifiedFillAttribute]: ""}} style={{paddingRight: width}}/>;
}

/**
 * Render a text node of a justified block. Its text is wrapped in an element
 * so that it can be found and measured, and once the block has been laid
 * out, it has line breaks put into it.
 */
function renderJustifiedLeaf(text: string, leafIndex: number, { classes, layouts }: JustifiedTextProps): React.ReactNode {
  const parts = layouts?.leafParts.get(leafIndex);
  return <span {...{[justifiedLeafAttribute]: leafIndex}}>
    {parts ? parts.map((part, i) => renderLeafPart(text, part, i, classes)) : text}
  </span>;
}

/**
 * Render the whitespace between two lines: one space of it (an ordinary one
 * if it has one, rather than a non-breaking one), and the rest in elements
 * that aren't displayed. Nothing of a run of zero-width spaces is displayed.
 */
function renderLineBreakWhitespace(whitespace: string, classes: JustifiedTextProps["classes"]): React.ReactNode {
  const ordinarySpaceIndex = whitespace.search(/[ \t\n\r\f]/);
  const spaceIndex = ordinarySpaceIndex >= 0 ? ordinarySpaceIndex : whitespace.indexOf("\u00a0");
  if (spaceIndex < 0) {
    return whitespace && <span className={classes.lineBreakCollapsed}>{whitespace}</span>;
  }
  const before = whitespace.slice(0, spaceIndex);
  const after = whitespace.slice(spaceIndex + 1);
  return <>
    {before && <span className={classes.lineBreakCollapsed}>{before}</span>}
    <span className={classes.lineBreakSpace}>{" "}</span>
    {after && <span className={classes.lineBreakCollapsed}>{after}</span>}
  </>;
}

function renderLeafPart(text: string, part: LeafPart, key: number, classes: JustifiedTextProps["classes"]): React.ReactNode {
  switch (part.type) {
    case "text": {
      const partText = text.slice(part.start, part.end);
      return part.natural ? <span key={key} className={classes.natural}>{partText}</span> : partText;
    }
    case "lineBreak": {
      // The space has to be the last thing on its line, after the filler,
      // for browsers not to stretch it
      return <span key={key} className={classNames(classes.lineBreak, part.hyphen && classes.hyphen)}>
        {part.fill !== null && renderLineFill(part.fill)}
        {renderLineBreakWhitespace(text.slice(part.start, part.end), classes)}
      </span>;
    }
  }
}

/**
 * Renders user-generated HTML, with progressive enhancements. Replaces
 * ContentItemBody, by parsing and recursing through an HTML parse tree rather
 * than doing post-mount modifications.
 *
 * Functionality from the old ContentItemBody which is supported:
 *   markHoverableLinks
 *   markScrollableBlocks
 *   replaceSubstrings
 *   applyIdInsertions
 *   markConditionallyVisibleBlocks
 *   markElicitBlocks
 *   collapseFootnotes
 *   wrapStrawPoll
 *   renderSpoilerBlocks
 * Functionality from the old ContentItemBody which is implemented, but not well tested:
 *   addCTAButtonEventListeners
 *   exposeInternalIds
 * Additional limitations:
 *   CDATA, directive, script, and style nodes are ignored. These will be
 *   stripped from user-generated content by the sanitizer but may show up in
 *   admin-generated posts.
 *
 * Not in ContentItemBody, but would be useful to add here: Truncation. Since
 * we're walking a parsed HTML tree, this is a better place for the
 * functionality that's currently handled by `truncatize`.
 */
let nextContentContextId = 0;

export const ContentItemBody = (props: ContentItemBodyProps) => {
  const { onContentReady, dangerouslySetInnerHTML, replacedSubstrings, className, ref, invertSubstitutionColors } = props;
  // Logged-out users get the default for the setting
  const userWantsJustifiedText = useFilteredCurrentUser(user => user?.justifiedText ?? false);
  const justified = !!props.justified && userWantsJustifiedText;
  const bodyRef = useRef<HTMLDivElement|null>(null);
  const [iframeWidgetLinkedStateGroup] = useState(createIframeWidgetLinkedStateGroup);
  const abstractThemeOptions = useAbstractThemeOptions();
  useStyles(codeHighlightStyles);
  const justifiedTextClasses = useStyles(justifiedTextStyles);
  const html = dangerouslySetInnerHTML.__html;
  const parsedHtml = useMemo(() => {
    const parsed = htmlparser2.parseDocument(html);
    if (replacedSubstrings && replacedSubstrings.length > 0) {
      applyReplaceSubstrings(parsed, replacedSubstrings, invertSubstitutionColors)
    }
    return parsed;
  }, [html, replacedSubstrings, invertSubstitutionColors]);

  const justifiedBlocks = useMemo(
    () => justified ? findJustifiedBlocks(parsedHtml.childNodes) : null,
    [justified, parsedHtml]
  );
  // Identifies what the text nodes numbered by `justifiedBlocks` contain,
  // which depends on the HTML and on where the replaced substrings split it
  const htmlHash = useMemo(() => cyrb53(html), [html]);
  const replacedStrings = replacedSubstrings?.map(({ replacedString, replace }) => `${replace}:${replacedString}`).join("\n") ?? "";
  const justifiedContentKey = justified ? `${htmlHash}\n${replacedStrings}` : null;
  const justifiedLayouts = useJustifiedLayouts(bodyRef, justifiedContentKey);

  useImperativeHandle(ref, () => ({
    containsNode: (node: Node): boolean => {
      return !!bodyRef.current?.contains(node);
    },
    getText: (): string => {
      return bodyRef.current?.textContent ?? ""
    },
    getAnchorEl: (): HTMLDivElement|null => {
      return bodyRef.current;
    },
  }));
  
  useEffect(() => {
    if (bodyRef.current) {
      return onContentReady?.(bodyRef.current);
    }
  }, [html, onContentReady]);

  // Put the TeX source of rendered equations into copied plaintext
  useEffect(() => {
    const container = bodyRef.current;
    if (!container) return;
    container.addEventListener('copy', handleMathCopy);
    return () => {
      container.removeEventListener('copy', handleMathCopy);
    };
  }, []);

  // Apply CSS Custom Highlights API syntax highlighting to code blocks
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
  }, [html]);

  const passedThroughProps: PassedThroughContentItemBodyProps = {
    ...pick(props, ["description", "nofollow", "lazyLoadImages", "contentStyleType", "replacedSubstrings", "idInsertions"]),
    themeName: abstractThemeOptions.name,
    bodyRef,
    justifiedText: justifiedBlocks && { ...justifiedBlocks, classes: justifiedTextClasses, layouts: justifiedLayouts },
  };
  
  return (
    <ContentItemBodyContext.Provider value={html}>
      <IframeWidgetLinkedStateContext.Provider value={iframeWidgetLinkedStateGroup}>
        <div className={classNames(className, justified && justifiedTextClasses.root)} lang={justified ? "en" : undefined} ref={bodyRef}>
          {parsedHtml.childNodes.map((child, i) => (
            <ContentItemBodyInner
              key={i}
              parsedHtml={child}
              passedThroughProps={passedThroughProps}
              root={true}
            />
          ))}
        </div>
      </IframeWidgetLinkedStateContext.Provider>
    </ContentItemBodyContext.Provider>
  );
}

const ContentItemBodyInner = ({parsedHtml, passedThroughProps, root=false, insertedAtStart, insideSpoiler=false, insideSvg=false}: {
  parsedHtml: DomHandlerChildNode,
  passedThroughProps: PassedThroughContentItemBodyProps,
  root?: boolean,
  insideSpoiler?: boolean,

  /**
   * Whether this element is inside an <svg> (eg a diagram), in which case
   * it's an SVG element rather than an HTML element, and gets rendered as-is.
   */
  insideSvg?: boolean,

  /**
   * An id-insertion which was targeted at an ancestor of this element, but which
   * was moved down into this element because that ancestor's contents are blocks
   * rather than inline content. See `getIdInsertionDescendIndex`.
   */
  insertedAtStart?: React.ReactNode,
}) => {
  const { replacedSubstrings, themeName } = passedThroughProps;
  const { captureEvent } = useTracking();
  
  switch (parsedHtml.type) {
    case htmlparser2.ElementType.CDATA:
    case htmlparser2.ElementType.Directive:
    case htmlparser2.ElementType.Root:
      return null;

    case htmlparser2.ElementType.Script: {
      // Embedded script tag. This can appear in posts/etc if they were last edited
      // by an admin (otherwise the validator will have stripped it out.)
      const scriptText: string = parsedHtml.childNodes
        .map((c,i) => c.type === htmlparser2.ElementType.Text ? c.data : "")
        .join("");
      return <script>{scriptText}</script>;
    }
    case htmlparser2.ElementType.Style: {
      // Embedded script tag. This can appear in posts/etc if they were last edited
      // by an admin (otherwise the validator will have stripped it out.) All children
      // must be text nodes.
      const styleText: string = parsedHtml.childNodes
        .map((c,i) => c.type === htmlparser2.ElementType.Text ? c.data : "")
        .join("");
      return <style>{styleText}</style>;
    }

    case htmlparser2.ElementType.Tag: {
      let TagName = parsedHtml.tagName.toLowerCase() as any;
      if (TagName === 'html' || TagName === 'body' || TagName === 'head') {
        TagName = 'div';
      }
      if (TagName in mapTagNames) {
        TagName = mapTagNames[TagName];
      }
      const attribs = translateAttribs(parsedHtml.attribs);
      if (TagName === 'a' && passedThroughProps.nofollow) {
        attribs.rel = addNofollowToRel(attribs.rel);
      }
      if (TagName === 'img' && attribs.src) {
        attribs.src = getCompressedImageUrl(attribs.src);
      }
      const id = attribs.id;
      const classNames = parsedHtml.attribs.class?.split(' ') ?? [];
      const isSpoilerElement = containsSpoilerClassName(classNames);
      if (insideSpoiler || isSpoilerElement) {
        const nonSpoilerClassNames = removeSpoilerClassNames(classNames);
        if (nonSpoilerClassNames.length > 0) {
          attribs.className = nonSpoilerClassNames.join(" ");
        } else {
          delete attribs.className;
        }
      }

      const { justifiedText } = passedThroughProps;
      if (justifiedText?.collapsedWhitespaceElements.has(parsedHtml)) {
        delete attribs.style.whiteSpace;
      }
      const justifiedBlockIndex = justifiedText?.blockIndexes.get(parsedHtml);
      const justifiedLineCount = typeof justifiedBlockIndex === "number" ? justifiedText?.layouts?.lineCounts.get(justifiedBlockIndex) : undefined;
      const lastLineFill = typeof justifiedBlockIndex === "number" ? justifiedText?.layouts?.lastLineFills.get(justifiedBlockIndex) : undefined;
      if (justifiedBlockIndex !== undefined) {
        attribs[justifiedTextAttribute] = "";
      }
      if (typeof justifiedBlockIndex === "number") {
        attribs[justifiedBlockAttribute] = justifiedBlockIndex;
      }
      if (justifiedLineCount !== undefined) {
        attribs[justifiedLinesAttribute] = justifiedLineCount;
      }
      if (lastLineFill?.isGeneratedContentMargin) {
        attribs.style = { ...attribs.style, [justifiedLastLineFillProperty]: `${lastLineFill.width}px` };
      }
      const lineBreakIndex = justifiedText?.lineBreakIndexes.get(parsedHtml);

      const ownIdInsertion = (id && passedThroughProps.idInsertions?.[id])
        ? passedThroughProps.idInsertions[id]
        : null;
      const idInsertion: React.ReactNode = (insertedAtStart && ownIdInsertion)
        ? <>{insertedAtStart}{ownIdInsertion}</>
        : (insertedAtStart ?? ownIdInsertion);

      // If this element has an insertion but its contents are blocks rather
      // than inline content, put the insertion inside the first of those
      // blocks, rather than at the start of this element.
      const descendIndex = idInsertion
        ? getIdInsertionDescendIndex(parsedHtml.childNodes)
        : null;

      // A spoiler block whose children are all blocks wraps each child in its
      // own element, so drop the whitespace between them rather than giving it
      // a wrapper of its own.
      const spoilerWithBlockChildren = isSpoilerElement && !insideSpoiler
        && blockLevelTagNames.has(TagName) && childrenAreBlockLevel(parsedHtml.childNodes);

      let mappedChildren: React.ReactNode[] = parsedHtml.childNodes.map((c,i) => (
        (spoilerWithBlockChildren && isWhitespaceTextNode(c))
          ? null
          : <ContentItemBodyInner
              key={i}
              parsedHtml={c}
              passedThroughProps={passedThroughProps}
              insertedAtStart={i===descendIndex ? idInsertion : undefined}
              insideSpoiler={insideSpoiler || isSpoilerElement}
              insideSvg={insideSvg || TagName === 'svg'}
            />
      ))

      if (classNames.includes("footnotes") && hasCollapsedFootnotes) {
        return <CollapsedFootnotes attributes={attribs} footnoteElements={mappedChildren}/>
      }

      if (attribs["style"]) {
        const transformedStyle = transformStylesForDarkMode(attribs["style"], themeName);
        attribs["style"] = transformedStyle;
      }
      for (const attribute of legacyHtmlColorAttributes) {
        if (attribs[attribute]) {
          attribs[attribute] = transformAttributeValueForDarkMode(attribs[attribute]);
        }
      }

      if (attribs['data-replacements'] && replacedSubstrings) {
        const substitutions = (JSON.parse(attribs['data-replacements']) as SubstitutionsAttr);
        return [applyReplacements(<>
          {mappedChildren}
        </>, substitutions, replacedSubstrings)];
      }

      let result: React.ReactNode|React.ReactNode[] = mappedChildren;
      if (idInsertion && descendIndex===null) {
        result = [
          <React.Fragment key="inserted">{idInsertion}</React.Fragment>,
           ...result
        ];
      }
      if (lastLineFill && !lastLineFill.isGeneratedContentMargin) {
        result = [...result, renderLineFill(lastLineFill.width)];
      }
      
      if (classNames.includes("conditionallyVisibleBlock")) {
        const visibilityOptionsStr = attribs["data-visibility"];
        if (visibilityOptionsStr) {
          let visibilityOptions: ConditionalVisibilitySettings|null = null;
          try {
            visibilityOptions = JSON.parse(visibilityOptionsStr)
          } catch {
            // eslint-disable-next-line no-console
            console.error("Error parsing conditional visibility options", visibilityOptionsStr);
          }
          if (visibilityOptions) {
            result = <ConditionalVisibilityBlockDisplay options={visibilityOptions!}>
              {result}
            </ConditionalVisibilityBlockDisplay>;
          }
        }
      }
      if (classNames.includes("elicit-binary-prediction")) {
        const elicitId = attribs['data-elicit-id'];
        if (elicitId) {
          result = <ElicitBlock questionId={elicitId}/>
        }
      }
      if (classNames.includes("review-results-table")) {
        const reviewResultsStr = attribs['data-review-results'];
        if (reviewResultsStr) {
          let data: { year: number; results: ReviewResultsEntry[] } | null = null;
          try {
            data = JSON.parse(reviewResultsStr) as { year: number; results: ReviewResultsEntry[] };
          } catch {
            // Fall through to default rendering on parse failure
          }
          if (data) {
            result = <ReviewResultsTableDisplay results={data.results} context="content-item-body" />;
          }
        }
      }
      if (classNames.includes("llm-content-block")) {
        // Ensure data-model-name has a value so the inline model label rendered
        // by CSS ::before (via attr()) is visible even when unspecified.
        if (!attribs['data-model-name']) {
          attribs['data-model-name'] = 'Unknown Model';
        }
      }
      if (classNames.includes("strawpoll-embed")) {
        result = <WrappedStrawPoll>
          {result}
        </WrappedStrawPoll>
      }
      if (classNames.includes(EXCALIDRAW_DIAGRAM_CLASS)) {
        result = <>
          <ExcalidrawFontFaces />
          {result}
        </>
      }
      if (classNames.includes("iframe-widget")) {
        const widgetId = attribs['data-iframe-widget-id'];
        if (widgetId) {
          return <HydratedIframeWidget widgetId={widgetId} attribs={attribs} isTopLevel={root} />;
        }
      }
      if (classNames.includes("ck-cta-button")) {
        if (attribs['data-href']) {
          attribs.href = validateUrl(attribs['data-href']);
        }
        const originalOnClick = attribs['onClick'];
        attribs['onClick'] = (ev: React.MouseEvent<HTMLAnchorElement>) => {
          captureEvent("ctaButtonClicked", {href: attribs['data-href']});
          originalOnClick?.(ev);
        }
      }
      if (attribs['data-internal-id']) {
        // If the element has a data-internal-id attribute, translate it into `id`. This is used in
        // some ckeditor plugins (Google Docs import, ckeditor5-poll, internal-block-links) to
        // support internal linking.
        // If the element already has an ID, create a wrapper span with the added ID. Otherwise add
        // it to the element.
        // TODO: The previous implementation of this also checked the document for elements with
        // the same ID, which is not implemented here (and is complicated significantly by render
        // timings). I'm not sure whether that's actually important.
        if (attribs.id) {
          result = <span id={attribs['data-internal-id']}>{result}</span>
        } else {
          attribs.id = attribs['data-internal-id'];
        }
      }

      if (TagName === 'pre' && classNames.includes('code-block')) {
        return (
          <ContentCodeBlockWithMenu attribs={attribs} classNames={classNames}>
            {result}
          </ContentCodeBlockWithMenu>
        );
      }

      if (isSpoilerElement && !insideSpoiler) {
        return <SpoilerBlock
          attributes={attribs}
          inline={!blockLevelTagNames.has(TagName)}
          hasBlockChildren={spoilerWithBlockChildren}
        >
          {result}
        </SpoilerBlock>
      }

      if (root && rootTagShouldBeHorizontallyScrollable(TagName, attribs)) {
        return <MaybeScrollableBlock TagName={TagName} attribs={attribs} bodyRef={passedThroughProps.bodyRef}>
          {result}
        </MaybeScrollableBlock>
      } else if (TagName === 'a' && !insideSvg) {
        return <HoverPreviewLink
          href={attribs.href}
          {...passedThroughProps}
          {...attribs}
        >
          {result}
        </HoverPreviewLink>
      } else if (parsedHtml.childNodes.length > 0) {
        return <TagName {...attribs}>
          {result}
        </TagName>
      } else if (lineBreakIndex !== undefined) {
        const lineBreakFill = justifiedText?.layouts?.lineBreakFills.get(lineBreakIndex);
        return <>
          {lineBreakFill !== undefined && renderLineFill(lineBreakFill)}
          <br {...attribs} {...{[justifiedLineBreakAttribute]: lineBreakIndex}}/>
        </>
      } else if (TagName === 'img' && passedThroughProps.lazyLoadImages) {
        return <img loading="lazy" {...attribs}/>
      } else {
        return <TagName {...attribs}/>
      }
    }

    case htmlparser2.ElementType.Text: {
      const { justifiedText } = passedThroughProps;
      const leafIndex = justifiedText?.leafIndexes.get(parsedHtml);
      return (justifiedText && leafIndex !== undefined)
        ? renderJustifiedLeaf(parsedHtml.data, leafIndex, justifiedText)
        : parsedHtml.data;
    }

    case htmlparser2.ElementType.Comment:
      return null;
  }
}

/**
 * Translate an attributes-dict from parsed HTML into something that can be
 * passed to React. In particular, if there's a `style` attribute, it will be
 * a string that needs to be converted into `CSSProperties` (a k-v dict); and,
 * if there's an attribute which React knows by a different name, apply the
 * inverse mapping, ie class->className, srcset->srcSet.
 *
 * This is NOT a sanitization/validation function. The expectation is that the
 * HTML was validated before it was passed to ContentItemBody and parsed.
 */
function translateAttribs(attribs: Record<string,string>): Record<string,any> {
  // React's server renderer emits string `on*` attributes on custom elements
  // (such as MathJax's `mjx-*` elements) as-is, so they're dropped here.
  let attribsCopy: any = Object.fromEntries(
    Object.entries(attribs).filter(([name]) => !/^on/i.test(name))
  );
  if ('style' in attribsCopy) {
    attribsCopy.style = parseInlineStyle(attribs.style);
  }

  for (const attribKey of Object.keys(attribsCopy)) {
    if (attribKey in mapAttributeNames) {
      attribsCopy[mapAttributeNames[attribKey]] = attribsCopy[attribKey];
      delete attribsCopy[attribKey];
    }
  }
  return attribsCopy;
}

/**
 * Mapping from HTML attribute names as they appear in HTML, to attribute names as React
 * wants them (ie, with camel-casing). Missing mappings will cause warnings from React,
 *  which look like:
 *   ```Invalid DOM property `allowfullscreen`. Did you mean `allowFullScreen`?```
 * Which don't break anything important but are spammy.
 */
const mapAttributeNames: Record<string,string> = {
  "srcset": "srcSet",
  "class": "className",
  "colspan": "colSpan",
  "columnspan": "columnSpan",
  "rowspan": "rowSpan",
  "allowfullscreen": "allowFullScreen",
  "for": "htmlFor",

  // SVG attributes (see svgAllowedAttributes in @/lib/utils/sanitize). Unlike
  // the browser's HTML parser, React doesn't fix the capitalization of SVG
  // attributes, and lowercased ones like "viewbox" don't work.
  "viewbox": "viewBox",
  "preserveaspectratio": "preserveAspectRatio",
  "maskunits": "maskUnits",
  "clippathunits": "clipPathUnits",
  "clip-path": "clipPath",
  "fill-opacity": "fillOpacity",
  "fill-rule": "fillRule",
  "stroke-width": "strokeWidth",
  "stroke-opacity": "strokeOpacity",
  "stroke-linecap": "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
  "stroke-dasharray": "strokeDasharray",
  "stroke-dashoffset": "strokeDashoffset",
  "stroke-miterlimit": "strokeMiterlimit",
  "font-family": "fontFamily",
  "font-size": "fontSize",
  "font-weight": "fontWeight",
  "font-style": "fontStyle",
  "text-anchor": "textAnchor",
  "dominant-baseline": "dominantBaseline",
}

/**
 * Mapping from tag names as they appear in HTML (lowercased by the parser) to
 * tag names as React wants them, for SVG elements whose names aren't
 * lowercase.
 */
const mapTagNames: Record<string,string> = {
  "clippath": "clipPath",
}

function camelCaseCssAttribute(input: string) {
  return input.replace(/-([a-z])/g, (_, char) => char.toUpperCase())
}

export function parseInlineStyle(input: string): CSSProperties {
  return input.split(';').reduce((obj, kv) => {
    let [key, val] = kv.split(':')
    key = key?.trim()
    val = val?.trim()
    if (key && val) {
      obj[camelCaseCssAttribute(key) as keyof CSSProperties] = val as any
    }
    return obj
  }, {} as CSSProperties)
}

function applyReplaceSubstrings(parsedHtml: DomHandlerChildNode, replacedSubstrings: ContentReplacedSubstringComponentInfo[], invertSubstitutionColors?: boolean): DomHandlerChildNode {
  // Traverse parsedHtml, producing an array of text nodes, a combined string
  // with the text of all those nodes, and text offsets for each. Node types
  // that contain non-normal text (CDATA, Script, Style) are skipped.
  //
  // Insert virtual text nodes containing newlines between block and list
  // elements (p, h1, h2...h6, ol, ul, li, img, ...). traverse() returns the
  // minimum number of newlines that should separate it from any sibling above
  // and below.
  type AnnotatedTextNode = {
    node: DomHandlerText|null,
    str: string,
  };
  type AnnotatedTextNodeWithOffset = AnnotatedTextNode & {
    offset: number
  };
  function traverse(node: DomHandlerChildNode): {
    textNodes: AnnotatedTextNode[],
    separationAbove: number,
    separationBelow: number
  } {
    switch (node.type) {
      case htmlparser2.ElementType.Text:
        const textNode = node;
        const str = textNode.data ?? "";
        return {
          textNodes: [{
            node: textNode,
            str,
          }],
          separationAbove: 0,
          separationBelow: 0,
        }
      case htmlparser2.ElementType.Root:
      case htmlparser2.ElementType.Tag: {
        // Text inside SVGs (eg the labels in diagrams) can't have HTML elements
        // inserted into it, so it's excluded
        if (node.type === htmlparser2.ElementType.Tag && node.tagName.toLowerCase() === 'svg') {
          return {
            textNodes: [],
            separationAbove: 0,
            separationBelow: 0,
          };
        }

        // Recurse
        const annotatedChildNodes = node.childNodes.map(n => traverse(n));

        // Separation above/below is the greater of the separation created by
        // this tag, and the separation created by its first/last child.
        const thisTagSeparation = (node.type === htmlparser2.ElementType.Tag)
          ? tagNameToNewlineCount(node.tagName.toLowerCase())
          : 0;
        const separationAbove = Math.max(thisTagSeparation, annotatedChildNodes[0]?.separationAbove ?? 0);
        const separationBelow = Math.max(thisTagSeparation, annotatedChildNodes[annotatedChildNodes.length-1]?.separationBelow ?? 0);
        
        // Insert separators between nodes
        const nodesWithSeparators: AnnotatedTextNode[] = [];
        for (let i=0; i<annotatedChildNodes.length; i++) {
          const annotatedChildNode = annotatedChildNodes[i];
          if (i>0) {
            let separation = Math.max(annotatedChildNode.separationAbove, annotatedChildNodes[i-1].separationBelow);
            if (separation > 0) {
              nodesWithSeparators.push({
                node: null,
                str: repeat('\n', separation),
              });
            }
          }
          nodesWithSeparators.push(...annotatedChildNode.textNodes);
        }
        
        return {
          textNodes: nodesWithSeparators,
          separationAbove,
          separationBelow,
        };
      }
      default:
        return {
          textNodes: [],
          separationAbove: 0,
          separationBelow: 0,
        };
    }
  }
  const textNodesWithSeparators: AnnotatedTextNode[] = traverse(parsedHtml).textNodes;
  const textNodesWithOffsets: AnnotatedTextNodeWithOffset[] = [];
  let currentOffset = 0;
  for (const textNode of textNodesWithSeparators) {
    textNodesWithOffsets.push({
      ...textNode,
      offset: currentOffset,
    });
    currentOffset += textNode.str.length;
  }
  const combinedText = textNodesWithOffsets.map(t => t.str).join("");

  // Locate replacements in the combined string, as offsets (or null if not present).
  const replacementRanges: Array<{ startOffset: number, endOffset: number, replacementIndex: number }> =
    replacedSubstrings.flatMap((replacedSubstring, i) => {
      // Trim, and remove any \r (sometimes this has CRLF when it should just be LF)
      const replacedString = replacedSubstring.replacedString.trim().replace(/\r/g, '');
      if (replacedSubstring.replace === 'first') {
        const idx = combinedText.indexOf(replacedString)
        if (idx < 0) return [];
        return [{
          startOffset: idx,
          endOffset: idx + replacedString.length,
          replacementIndex: i,
        }];
      } else {
        const indices = findStringMultiple(replacedString, combinedText);
        return indices.map(idx => ({
          startOffset: idx,
          endOffset: idx + replacedString.length,
          replacementIndex: i
        }));
      }
    }
  )

  // Modify the parse tree (in place) to split text nodes at substitution boundaries.
  const splitTextNodes: Array<{
    node: DomHandlerText
    offset: number
    substitutions: SubstitutionsAttr,
  }> = [];
  const splitOffsets = uniq(replacementRanges.flatMap(r => [r.startOffset, r.endOffset])).sort((a,b) => a-b);
  for (const textNode of textNodesWithOffsets) {
    // Spacers can't be split (and also the start/end of a substitution will
    // never land on one because substitutions are trimmed)
    if (!textNode.node) {
      continue;
    }
    const nodeSplitOffsets = splitOffsets
      .filter(o => o > textNode.offset && o < textNode.offset + textNode.str.length)
      .map(o => o - textNode.offset);
    if (nodeSplitOffsets.length > 0) {
      const newSplitNodes = splitTextNode(textNode.node, nodeSplitOffsets);
      let withinNodeOffset = 0;
      for (const newSplitNode of newSplitNodes) {
        splitTextNodes.push({
          node: newSplitNode,
          offset: textNode.offset + withinNodeOffset,
          substitutions: [],
        });
        withinNodeOffset += newSplitNode.data?.length ?? 0;
      }
    } else {
      splitTextNodes.push({
        node: textNode.node,
        offset: textNode.offset,
        substitutions: [],
      });
    }
  }

  // Mark split text nodes with the replacements that apply to them
  for (let i=0; i<replacementRanges.length; i++) {
    const replacementRange = replacementRanges[i];
    let first = true;
    for (const textNode of splitTextNodes) {
      if (textNode.offset >= replacementRange.startOffset && textNode.offset < replacementRange.endOffset) {
        textNode.substitutions.push({
          substitutionIndex: replacementRange.replacementIndex,
          isSplitContinuation: !first,
          invertColors: invertSubstitutionColors,
        });
        first = false;
      }
    }
  }

  // Modify the parse tree (in place) to wrap text nodes inside substituted ranges with a <span data-replacements="...">.
  for (const textNode of splitTextNodes) {
    if (textNode.substitutions.length > 0) {
      const span = new DomHandlerElement(
        'span',
        {"data-replacements": JSON.stringify(textNode.substitutions)},
        []
      );
      htmlparser2.DomUtils.replaceElement(textNode.node, span);
      htmlparser2.DomUtils.appendChild(span, textNode.node);
    }
  }
  return parsedHtml;
}

function tagNameToNewlineCount(tagName: string): number {
  switch (tagName) {
    case "p":
    case "h1": case "h2": case "h3": case "h4": case "h5": case "h6":
      return 2;
    case "ul": case "ol": case "li":
    case "div":
      return 1;
    default:
      return 0;
  }
}

function splitTextNode(textNode: DomHandlerText, splitOffsets: number[]): DomHandlerText[] {
  // Partion textNode into n+1 Text nodes, each containing a substring, with the given splitOffsets.
  let newTextNodes: DomHandlerText[] = [];
  let lengthSoFar = 0;
  for (let i=0; i<splitOffsets.length; i++) {
    const replacementResult = splitText(textNode, splitOffsets[i] - lengthSoFar);
    if (replacementResult) {
      const [insertedTextNode, replacedTextNode] = replacementResult;
      newTextNodes.push(insertedTextNode);
      textNode = replacedTextNode;
      lengthSoFar += insertedTextNode.data?.length ?? 0;
    }
  }
  return [...newTextNodes, textNode];
}

function findStringMultiple(needle: string, haystack: string): number[] {
  const indices: number[] = [];
  if (!needle.length) return indices;
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    indices.push(index);
    index = haystack.indexOf(needle, index + 1);
  }
  return indices;
}

function applyReplacements(element: React.ReactNode, substitutions: SubstitutionsAttr, replacements: ContentReplacedSubstringComponentInfo[]): React.ReactNode {
  for (const substitution of substitutions) {
    const replacement = replacements[substitution.substitutionIndex];
    const Component = replacementComponentMap[replacement.componentName];
    element = <Component key="replacement" {...replacement.props} isSplitContinuation={substitution.isSplitContinuation} invertColors={substitution.invertColors}>
      {element}
    </Component>;
  }
  return element;
}

function splitText(textNode: DomHandlerText, splitOffset: number): [DomHandlerText, DomHandlerText]|null {
  const text = textNode.data;
  if (splitOffset > 0 && splitOffset < text.length) {
    const insertedTextNode = new DomHandlerText(text.slice(0, splitOffset));
    htmlparser2.DomUtils.prepend(textNode, insertedTextNode);
    const replacedTextNode = new DomHandlerText(text.slice(splitOffset));
    htmlparser2.DomUtils.replaceElement(textNode, replacedTextNode);
    return [insertedTextNode, replacedTextNode];
  }
  return null;
}

const legacyHtmlColorAttributes = ["bgcolor"];

const cssAttributesNeedingTransform: Record<string,boolean> = {
  "background": true,
  "backgroundColor": true,
  "color": true,
};

const borderAttributesNeedingTransform: Record<string,boolean> = {
  "border": true,
  "borderTop": true,
  "borderRight": true,
  "borderBottom": true,
  "borderLeft": true,
  "borderColor": true,
  "borderTopColor": true,
  "borderRightColor": true,
  "borderBottomColor": true,
  "borderLeftColor": true,
};

const colorTokenRegex = /rgba?\([^)]*\)|#[0-9a-f]+|[a-z]+/gi;

function transformStylesForDarkMode(styles: Record<string,string>, themeName: UserThemeSetting): Record<string,string> {
  if (themeName === 'dark' || themeName === 'auto') {
    return Object.fromEntries(Object.entries(styles).map(([attribute,value]) => {
      if (cssAttributesNeedingTransform[attribute]) {
        const darkModeValue = transformCssColorAttributeForDarkMode(attribute, value);
        if (themeName === "auto" && darkModeValue !== value) {
          return [attribute, `light-dark(${value},${darkModeValue})`];
        } else {
          return [attribute, darkModeValue];
        }
      } else if (borderAttributesNeedingTransform[attribute]) {
        return [attribute, transformBorderValueForDarkMode(value, themeName)];
      } else {
        return [attribute, value];
      }
    }));
  } else {
    return styles;
  }
}

function transformCssColorAttributeForDarkMode(attribute: string, value: string): string {
  // Text colors we can't parse are left as-is, because the black fallback
  // used for backgrounds would make the text unreadable in dark mode
  if (attribute === "color") {
    return invertColorForDarkMode(value) ?? value;
  }
  return transformAttributeValueForDarkMode(value);
}

function transformAttributeValueForDarkMode(attributeValue: string): string {
  // If unable to parse a color (eg an unsupported color format), use black
  // as a safe dark-mode background color
  return invertColorForDarkMode(attributeValue) ?? "#000000";
}

function transformBorderValueForDarkMode(attributeValue: string, themeName: UserThemeSetting): string {
  return attributeValue.replace(colorTokenRegex, (token) => {
    const darkModeColor = invertColorForDarkMode(token);
    if (!darkModeColor) {
      return token;
    }
    return themeName === "auto" ? `light-dark(${token},${darkModeColor})` : darkModeColor;
  });
}

function invertColorForDarkMode(color: string): string|null {
  const normalized = color.trim().toLowerCase();
  const colorReplacements = getColorReplacementsCache();
  if (!colorReplacements[normalized]) {
    const parsedColor = parseColor(normalized);
    if (!parsedColor) {
      return null;
    }
    colorReplacements[normalized] = colorToString(invertColorPreservingHue(parsedColor));
  }
  return colorReplacements[normalized];
}
