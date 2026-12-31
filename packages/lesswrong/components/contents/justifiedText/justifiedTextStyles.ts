import { defineStyles } from "@/components/hooks/defineStyles";
import { getClassName } from "@/lib/jssStyles";
import { renderedShrinkEm } from "./paragraphLayout";

/** On every block that's set as justified text */
export const justifiedTextAttribute = "data-justified-text";
/** On the blocks whose lines we can choose, with the block's index */
export const justifiedBlockAttribute = "data-justified-block";
/** On a block which is rendered with the lines we chose for it, with how many lines that is */
export const justifiedLinesAttribute = "data-justified-lines";
/** On the element wrapped around each text node in those blocks, with the text node's index */
export const justifiedLeafAttribute = "data-justified-leaf";
/** On each <br> in those blocks, with its index */
export const justifiedLineBreakAttribute = "data-justified-break";
/** On the invisible fillers after lines that aren't stretched */
export const justifiedFillAttribute = "data-justified-fill";
/**
 * Set on a block whose last line needs a filler, but which ends with content
 * that it generates itself (its ::after), to the width of the filler. An
 * element can't be rendered after that content, so the filler is its right
 * margin instead.
 */
export const justifiedLastLineFillProperty = "--justified-last-line-fill";
/**
 * Set on the root while the lines we chose are out of date (eg while the
 * window is being resized), or on a block while the lines we chose for it
 * are (eg while a float beside it is being resized). It turns all of the
 * below off, so that the browser wraps the text as it normally would.
 */
export const justifiedStaleAttribute = "data-justified-stale";

const name = "JustifiedText";
const upToDate = `:not([${justifiedStaleAttribute}])`;
/** A block that's rendered with the lines we chose for it, as a selector inside the root's rule and as one on its own */
const laidOutBlockInRoot = `&${upToDate} [${justifiedLinesAttribute}]${upToDate}`;
const laidOutBlock: string = `.${getClassName<typeof justifiedTextStyles>(name, "root")}${upToDate} [${justifiedLinesAttribute}]${upToDate}`;

/**
 * A block that's been laid out only has line breaks where we put them, and
 * the browser stretches every line to the full width. See paragraphLayout.ts.
 */
export const justifiedTextStyles = defineStyles(name, () => ({
  root: {
    [`& [${justifiedTextAttribute}]`]: {
      textAlign: "justify",
      hyphens: "auto",
      hyphenateLimitChars: "8 4 4",
    },
    [laidOutBlockInRoot]: {
      whiteSpace: "nowrap",
      wordSpacing: `-${renderedShrinkEm}em`,
      textAlignLast: "justify",
      hyphens: "manual",
    },
    // Unlike the rest, this would affect the layout inside inline blocks
    [`${laidOutBlockInRoot} > *`]: {
      textAlignLast: "auto",
    },
    // Text doesn't wrap even inside an element with its own white-space
    [`${laidOutBlockInRoot} [${justifiedLeafAttribute}]`]: {
      whiteSpace: "nowrap",
    },
    [`&[${justifiedStaleAttribute}] [${justifiedFillAttribute}]`]: {
      display: "none",
    },
    [`& [${justifiedStaleAttribute}] [${justifiedFillAttribute}]`]: {
      display: "none",
    },
    [`${laidOutBlockInRoot}::after`]: {
      marginRight: `var(${justifiedLastLineFillProperty}, 0px)`,
    },
  },
  natural: {
    [`${laidOutBlock} &`]: {
      wordSpacing: "normal",
    },
  },
  // Being generated content, the line break and the hyphen aren't part of
  // the text that's selected or copied
  lineBreak: {
    [`${laidOutBlock} &::after`]: {
      content: '"\\A"',
      whiteSpace: "pre",
    },
  },
  // One space of the whitespace between two lines is rendered, so that it's
  // in innerText, in what's copied, and in what find-in-page searches. It
  // has no size, and mustn't be stretched with the rest of its line.
  // Chromium and WebKit don't stretch a preserved space that's the last
  // thing on its line. (A collapsible one, Chromium 124 stretches, and
  // WebKit leaves out of innerText if it's beside an inline block.) Firefox
  // stretches either, unless `text-justify` says not to. None of them
  // stretches an inline block, which is what this used to be, but Chromium's
  // find-in-page doesn't match a phrase across one.
  lineBreakSpace: {
    [`${laidOutBlock} &`]: {
      fontSize: 0,
      lineHeight: 0,
      whiteSpace: "pre",
      textJustify: "none",
    },
  },
  // The rest of that whitespace is still in the document, but isn't
  // rendered, as if it had collapsed
  lineBreakCollapsed: {
    [`${laidOutBlock} &`]: {
      display: "none",
    },
  },
  hyphen: {
    [`${laidOutBlock} &::before`]: {
      content: '"-"',
    },
  },
}));
