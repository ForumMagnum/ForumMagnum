import { useEffect, type RefObject } from 'react';
import { justify, unjustify, type JustifyController } from 'justif';
import { hyphenateEnUS } from 'justif/hyphenate/en-us';
import { defineStyles } from '../hooks/useStyles';

/**
 * How a block of justified text gets its line breaks: "enhanced" blocks are
 * laid out by justif, "native" blocks by the browser.
 */
export type JustifiedBlockMode = "native" | "enhanced";

export const justifiedTextAttribute = "data-justified-text";

export const justifiedTextStyles = defineStyles("JustifiedText", () => ({
  root: {
    [`& [${justifiedTextAttribute}]`]: {
      textAlign: "justify",
      hyphens: "auto",
      hyphenateLimitChars: "8 4 4",
    },
  },
}));

/**
 * justif never breaks a line inside a word, so a word that's wider than its
 * block (a long URL or identifier) sticks out of it, where the browser would
 * have wrapped it. Give blocks like that back to the browser. Hanging
 * punctuation sticks out too, but by less than this.
 */
function releaseIfOverflowing(block: HTMLElement) {
  const overhang = block.scrollWidth - block.clientWidth;
  if (overhang > parseFloat(getComputedStyle(block).fontSize)) {
    unjustify(block);
  }
}

/**
 * The blocks of every body that asked to be laid out during one task. Each
 * call to justif measures the page's layout, so a page with a few hundred
 * bodies on it (one per comment), which all mount together, is laid out far
 * faster with one call than with one call per body.
 */
interface JustifyBatch {
  blocks: Set<Element>
  bodyCount: number
  controller: JustifyController|null
}

let openBatch: JustifyBatch|null = null;

function layOutBatch(batch: JustifyBatch) {
  openBatch = null;
  if (batch.bodyCount === 0) return;

  batch.controller = justify(batch.blocks, {
    hyphenate: hyphenateEnUS,
    onRelayout: releaseIfOverflowing,
  });
}

function startBatch(): JustifyBatch {
  const batch: JustifyBatch = { blocks: new Set(), bodyCount: 0, controller: null };
  queueMicrotask(() => layOutBatch(batch));
  return batch;
}

function addToBatch(blocks: Element[]): JustifyBatch {
  const batch = openBatch ?? startBatch();
  openBatch = batch;
  blocks.forEach(block => batch.blocks.add(block));
  batch.bodyCount++;
  return batch;
}

function releaseFromBatch(batch: JustifyBatch, blocks: Element[]) {
  batch.bodyCount--;
  if (!batch.controller) {
    blocks.forEach(block => batch.blocks.delete(block));
  } else if (batch.bodyCount === 0) {
    batch.controller.destroy();
  } else {
    unjustify(blocks);
  }
}

/**
 * Have justif lay out the blocks inside `containerRef` which are marked as
 * enhanced. `layoutKey` identifies the set of blocks and their contents: the
 * layout is redone when it changes, and nothing is laid out while it's null.
 *
 * This is a passive effect rather than a layout effect, because justif has to
 * measure the text as it will be displayed. Stylesheets are inserted by
 * layout effects in the components that use them, and those of our ancestors
 * (which set the font) run after ours would. It also means that descendants
 * which measure themselves in passive effects (MaybeScrollableBlock) see the
 * browser's layout, rather than justif's, which hangs punctuation past the
 * edge of the block.
 */
export function useJustifiedText(containerRef: RefObject<HTMLElement|null>, layoutKey: string|null) {
  useEffect(() => {
    const container = containerRef.current;
    if (layoutKey === null || !container) return;

    const blocks = Array.from(container.querySelectorAll(`[${justifiedTextAttribute}="enhanced"]`));
    const batch = addToBatch(blocks);
    return () => releaseFromBatch(batch, blocks);
  }, [containerRef, layoutKey]);
}
