import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { layOutBlock, type BlockLayout, type LastLineFill, type LeafPart } from "./paragraphLayout";
import { getMeasurementsKey, measureBlock } from "./measureBlock";
import { justifiedBlockAttribute, justifiedStaleAttribute } from "./justifiedTextStyles";

/** How to render the blocks of a piece of content which have been laid out as justified lines */
export interface JustifiedLayouts {
  /** For each block that's been laid out, the filler after its last line, if it has one */
  lastLineFills: Map<number, LastLineFill|null>
  /** The width of the filler before each <br> that has one */
  lineBreakFills: Map<number, number>
  /** How to render each text node that isn't just rendered as its text */
  leafParts: Map<number, LeafPart[]>
}

interface LaidOutContent {
  /** Identifies the content that the layouts are of */
  contentKey: string
  layouts: JustifiedLayouts
}

/**
 * The last layout of each block, and the measurements it was for. Blocks are
 * measured again whenever something might have changed, which is much more
 * often than anything has.
 */
const lastBlockLayouts = new WeakMap<HTMLElement, { measurementsKey: string, layout: BlockLayout|null }>();

function measureAndLayOutBlock(block: HTMLElement, root: HTMLElement): BlockLayout|null {
  const measurements = measureBlock(block, root);
  if (!measurements) return null;

  const measurementsKey = getMeasurementsKey(measurements);
  const last = lastBlockLayouts.get(block);
  if (last?.measurementsKey === measurementsKey) return last.layout;

  const layout = layOutBlock(measurements);
  lastBlockLayouts.set(block, { measurementsKey, layout });
  return layout;
}

function layOutBlocks(root: HTMLElement): JustifiedLayouts {
  const blocks = Array.from(root.querySelectorAll<HTMLElement>(`[${justifiedBlockAttribute}]`));
  const laidOut = blocks.flatMap(block => {
    const layout = measureAndLayOutBlock(block, root);
    return layout ? [{ blockIndex: Number(block.getAttribute(justifiedBlockAttribute)), layout }] : [];
  });
  return {
    lastLineFills: new Map(laidOut.map(({ blockIndex, layout }) => [blockIndex, layout.lastLineFill])),
    lineBreakFills: new Map(laidOut.flatMap(({ layout }) => Array.from(layout.lineBreakFills))),
    leafParts: new Map(laidOut.flatMap(({ layout }) => Array.from(layout.leafParts))),
  };
}

function serializeLayouts({ lastLineFills, lineBreakFills, leafParts }: JustifiedLayouts): string {
  return JSON.stringify([Array.from(lastLineFills), Array.from(lineBreakFills), Array.from(leafParts)]);
}

/**
 * Layouts are redone, some time after the first, when the content is
 * resized or a font loads. All of the pieces of content on the page that
 * need redoing are redone together, after things have settled for this long,
 * so that everything is measured before any of it is re-rendered.
 */
const updateDelayMs = 100;
const pendingUpdates = new Set<() => void>();
let pendingUpdatesTimer: ReturnType<typeof setTimeout>|null = null;

function runPendingUpdates() {
  const updates = Array.from(pendingUpdates);
  pendingUpdates.clear();
  pendingUpdatesTimer = null;
  updates.forEach(update => update());
}

function scheduleUpdate(update: () => void) {
  pendingUpdates.add(update);
  if (pendingUpdatesTimer) clearTimeout(pendingUpdatesTimer);
  pendingUpdatesTimer = setTimeout(runPendingUpdates, updateDelayMs);
}

/** The update functions of all the content that's currently laid out, which get called when a font loads */
const fontDependentUpdates = new Set<() => void>();

function handleFontsLoaded() {
  fontDependentUpdates.forEach(scheduleUpdate);
}

function updateOnFontLoad(update: () => void) {
  if (fontDependentUpdates.size === 0) {
    document.fonts.addEventListener("loadingdone", handleFontsLoaded);
  }
  fontDependentUpdates.add(update);
}

function stopUpdating(update: () => void) {
  pendingUpdates.delete(update);
  fontDependentUpdates.delete(update);
  if (fontDependentUpdates.size === 0) {
    document.fonts.removeEventListener("loadingdone", handleFontsLoaded);
  }
}

/**
 * Lay out the blocks inside `rootRef` which are marked as justified blocks,
 * and keep them laid out as the content is resized and as fonts load.
 * `contentKey` identifies what's rendered inside the root; nothing is laid
 * out while it's null. Returns null until the current content has been laid
 * out, which happens before it's first painted.
 */
export function useJustifiedLayouts(rootRef: RefObject<HTMLElement|null>, contentKey: string|null): JustifiedLayouts|null {
  const [laidOut, setLaidOut] = useState<LaidOutContent|null>(null);
  // What was last laid out, the size of the root once that was rendered, and
  // whether an update was skipped because the root wasn't displayed
  const lastLayoutRef = useRef({ signature: "", width: 0, height: 0, skippedWhileHidden: false });

  const update = useCallback(() => {
    const root = rootRef.current;
    if (!root || contentKey === null) return;
    // If the root isn't displayed (as when it's part of a page that's been
    // navigated away from but is still mounted), there's nothing to measure,
    // and the layouts are kept, and redone once it's displayed again
    if (root.clientWidth === 0) {
      lastLayoutRef.current.skippedWhileHidden = true;
      return;
    }
    lastLayoutRef.current.skippedWhileHidden = false;

    const layouts = layOutBlocks(root);
    const signature = `${contentKey}\n${serializeLayouts(layouts)}`;
    if (signature === lastLayoutRef.current.signature) {
      root.removeAttribute(justifiedStaleAttribute);
    } else {
      lastLayoutRef.current.signature = signature;
      setLaidOut({ contentKey, layouts });
    }
  }, [rootRef, contentKey]);

  // A font that the content uses can start loading when the content is first
  // measured, and finish before a passive effect would run, so this listens
  // for fonts loading from the same task that measures it
  const enabled = contentKey !== null;
  useLayoutEffect(() => {
    update();
    if (!enabled) return;
    updateOnFontLoad(update);
    return () => stopUpdating(update);
  }, [enabled, update]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.removeAttribute(justifiedStaleAttribute);
    if (root.clientWidth > 0 || lastLayoutRef.current.signature === "") {
      lastLayoutRef.current.width = root.clientWidth;
      lastLayoutRef.current.height = root.offsetHeight;
    }
  }, [rootRef, laidOut]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;

    const resizeObserver = new ResizeObserver(() => {
      const { width, height, skippedWhileHidden } = lastLayoutRef.current;
      if (root.clientWidth === 0) return;

      if (root.clientWidth !== width) {
        // The lines we chose no longer fit, so let the browser wrap the text
        // until we've chosen new ones. That changes the root's height, which
        // a ResizeObserver callback mustn't do to what it's observing, so
        // it's left for the next frame.
        requestAnimationFrame(() => root.setAttribute(justifiedStaleAttribute, ""));
        scheduleUpdate(update);
      } else if (root.offsetHeight !== height || skippedWhileHidden) {
        // Something inside has changed size, like an image loading, or a
        // font loaded while the root wasn't displayed
        scheduleUpdate(update);
      }
    });
    resizeObserver.observe(root);

    return () => {
      resizeObserver.disconnect();
      pendingUpdates.delete(update);
    };
  }, [rootRef, enabled, update]);

  return (laidOut && laidOut.contentKey === contentKey) ? laidOut.layouts : null;
}
