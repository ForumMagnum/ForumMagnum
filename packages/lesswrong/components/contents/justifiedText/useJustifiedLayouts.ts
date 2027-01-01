import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { getLineWidth, type LineWidths } from "./lineBreaking";
import { layOutBlock, type BlockLayout, type LastLineFill, type LeafPart } from "./paragraphLayout";
import { getMeasurementsKey, measureBlock } from "./measureBlock";
import { getCurrentLineWidths, getFloatBoxes, layOutJustifiedBlocks, type FloatBox, type FloatSource } from "./contentGeometry";
import { justifiedBlockAttribute, justifiedStaleAttribute } from "./justifiedTextStyles";

/** How to render the blocks of a piece of content which have been laid out as justified lines */
export interface JustifiedLayouts {
  /** How many lines each block that's been laid out has */
  lineCounts: Map<number, number>
  /** The filler after the last line of each block that has one */
  lastLineFills: Map<number, LastLineFill>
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

interface LastBlockLayout {
  measurementsKey: string
  layout: BlockLayout|null
  lineWidths: LineWidths
  /** How many of the content's floats come before the block */
  floatsBefore: number
}

/**
 * The last layout of each block, and the measurements it was for. Blocks are
 * measured again whenever something might have changed, which is much more
 * often than anything has.
 */
const lastBlockLayouts = new WeakMap<HTMLElement, LastBlockLayout>();

function measureAndLayOutBlock(block: HTMLElement, style: CSSStyleDeclaration, lineWidths: LineWidths, floatsBefore: number): BlockLayout|null {
  const measurements = measureBlock(block, style, lineWidths);
  if (!measurements) {
    lastBlockLayouts.delete(block);
    return null;
  }

  const measurementsKey = getMeasurementsKey(measurements);
  const last = lastBlockLayouts.get(block);
  const layout = last?.measurementsKey === measurementsKey ? last.layout : layOutBlock(measurements);
  lastBlockLayouts.set(block, { measurementsKey, layout, lineWidths, floatsBefore });
  return layout;
}

interface ContentLayouts {
  layouts: JustifiedLayouts
  /** The floats in the content, in document order */
  floats: FloatSource[]
}

/**
 * Lay out the blocks of the content inside `root`. If `leaveBlocksAfterFloats`,
 * only those that come before all of the content's floats, which are the
 * ones whose layouts don't depend on where anything is.
 */
function layOutContent(root: HTMLElement, leaveBlocksAfterFloats: boolean): ContentLayouts {
  const { laidOutBlocks, floats } = layOutJustifiedBlocks(root, (block, style, lineWidths, floatsBefore) => {
    if (leaveBlocksAfterFloats && floatsBefore > 0) {
      lastBlockLayouts.delete(block);
      return null;
    }
    return measureAndLayOutBlock(block, style, lineWidths, floatsBefore);
  });
  const laidOut = laidOutBlocks.map(({ block, layout }) => ({ blockIndex: Number(block.getAttribute(justifiedBlockAttribute)), layout }));
  const layouts = {
    lineCounts: new Map(laidOut.map(({ blockIndex, layout }) => [blockIndex, layout.lineCount])),
    lastLineFills: new Map(laidOut.flatMap(({ blockIndex, layout }) => layout.lastLineFill ? [[blockIndex, layout.lastLineFill]] : [])),
    lineBreakFills: new Map(laidOut.flatMap(({ layout }) => Array.from(layout.lineBreakFills))),
    leafParts: new Map(laidOut.flatMap(({ layout }) => Array.from(layout.leafParts))),
  };
  return { layouts, floats };
}

/** Identifies some content and the layouts of its blocks */
function getLayoutsSignature(contentKey: string, { lineCounts, lastLineFills, lineBreakFills, leafParts }: JustifiedLayouts): string {
  const serializedLayouts = JSON.stringify([Array.from(lineCounts), Array.from(lastLineFills), Array.from(lineBreakFills), Array.from(leafParts)]);
  return `${contentKey}\n${serializedLayouts}`;
}

/** How different the width of a line can be from what it was laid out for, without it needing to be laid out again */
const lineWidthTolerance = 0.05;

function hasChangedLineWidths(block: HTMLElement, floatBoxes: Array<FloatBox|null>): boolean {
  const last = lastBlockLayouts.get(block);
  if (!last || last.floatsBefore === 0 || block.hasAttribute(justifiedStaleAttribute)) return false;

  const floatsBefore = floatBoxes.slice(0, last.floatsBefore).filter(box => box !== null);
  const lineWidths = getCurrentLineWidths(block, floatsBefore);
  if (!lineWidths) return false;
  // Only the lines that the block has matter, if we know how many that is
  const differingLineCount = Math.max(lineWidths.leading.length, last.lineWidths.leading.length) + 1;
  const lineCount = last.layout?.lineCount ?? differingLineCount;
  return Array.from({ length: lineCount }, (_, lineIndex) => lineIndex).some(lineIndex => (
    Math.abs(getLineWidth(lineWidths, lineIndex) - getLineWidth(last.lineWidths, lineIndex)) > lineWidthTolerance
  ));
}

/**
 * Find the blocks whose lines are no longer the widths that they were laid
 * out for, because a float beside them has changed size or because they've
 * moved, and have the browser wrap their text until they're laid out again.
 */
function markBlocksWithChangedLineWidthsStale(root: HTMLElement, floats: FloatSource[]) {
  const floatBoxes = getFloatBoxes(floats);
  const blocks = Array.from(root.querySelectorAll<HTMLElement>(`[${justifiedBlockAttribute}]`));
  const changedBlocks = blocks.filter(block => hasChangedLineWidths(block, floatBoxes));
  changedBlocks.forEach(block => block.setAttribute(justifiedStaleAttribute, ""));
}

function hasStaleBlocks(root: HTMLElement): boolean {
  return root.querySelector(`[${justifiedStaleAttribute}]`) !== null;
}

/**
 * Have everything in the content rendered with the lines chosen for it
 * again. Returns whether the browser was wrapping the text of any of it.
 */
function clearStale(root: HTMLElement): boolean {
  const staleBlocks = root.querySelectorAll(`[${justifiedStaleAttribute}]`);
  const wasStale = root.hasAttribute(justifiedStaleAttribute) || staleBlocks.length > 0;
  root.removeAttribute(justifiedStaleAttribute);
  staleBlocks.forEach(block => block.removeAttribute(justifiedStaleAttribute));
  return wasStale;
}

/**
 * Layouts are redone, some time after the first, when the content is
 * resized, a float in it is resized, or a font loads. That waits until
 * things have settled for this long. All of the pieces of content on the
 * page that are due at once are redone together, so that everything is
 * measured before any of it is re-rendered.
 */
const updateDelayMs = 100;
/**
 * If a float changes size again within `floatResettleWindowMs` of the blocks
 * beside it having been laid out again, they wait twice as long as they did
 * the last time before being laid out again, up to this long. So the blocks
 * beside a float that keeps changing size are left to the browser, rather
 * than being laid out over and over.
 */
const maxUpdateDelayMs = 1600;
const floatResettleWindowMs = 500;
/** When each piece of content that needs redoing will have been settled for long enough */
const pendingUpdates = new Map<() => void, number>();
let pendingUpdatesTimer: ReturnType<typeof setTimeout>|null = null;

function startPendingUpdatesTimer() {
  if (pendingUpdatesTimer) clearTimeout(pendingUpdatesTimer);
  pendingUpdatesTimer = pendingUpdates.size > 0
    ? setTimeout(runDueUpdates, Math.max(0, Math.min(...pendingUpdates.values()) - performance.now()))
    : null;
}

function runDueUpdates() {
  const now = performance.now();
  const dueUpdates = Array.from(pendingUpdates).filter(([_update, dueTime]) => dueTime <= now).map(([update]) => update);
  dueUpdates.forEach(update => pendingUpdates.delete(update));
  dueUpdates.forEach(update => update());
  startPendingUpdatesTimer();
}

function scheduleUpdate(update: () => void, delayMs = updateDelayMs) {
  const dueTime = Math.max(pendingUpdates.get(update) ?? 0, performance.now() + delayMs);
  pendingUpdates.set(update, dueTime);
  startPendingUpdatesTimer();
}

/** The update functions of all the content that's currently laid out, which get called when a font loads */
const fontDependentUpdates = new Set<() => void>();

function handleFontsLoaded() {
  fontDependentUpdates.forEach(update => scheduleUpdate(update));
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

interface FloatObserver {
  observer: ResizeObserver
  observed: Set<Element>
}

/** Have the observer watch the floats that are elements, and stop watching what were floats before */
function observeFloats({ observer, observed }: FloatObserver, floats: FloatSource[]) {
  const elements = new Set(floats.filter(float => !float.isGenerated).map(float => float.element));
  Array.from(observed).filter(element => !elements.has(element)).forEach(element => {
    observer.unobserve(element);
    observed.delete(element);
  });
  Array.from(elements).filter(element => !observed.has(element)).forEach(element => {
    observer.observe(element);
    observed.add(element);
  });
}

/**
 * Where there are floats, the layout of a block depends on where it is,
 * which depends on the layouts of the blocks before it. So the content is
 * laid out again once it's been rendered, and again if that changes
 * anything, up to this many times. If the layouts are still changing then,
 * the blocks after the first float are left to the browser.
 */
const maxLayoutPasses = 5;

interface LastLayout {
  /** What was last laid out */
  signature: string
  laidOut: LaidOutContent|null
  /** How many times in a row the content had been laid out before that, each because of what the one before changed */
  pass: number
  floats: FloatSource[]
  /** When the browser last stopped wrapping the text of blocks whose lines had been out of date */
  staleClearedTime: number
  /** How long the blocks beside a float last waited to be laid out again, after the float changed size */
  floatSettleDelayMs: number
  /** The size of the root once that was rendered */
  width: number
  height: number
  /** Whether an update was skipped because the root wasn't displayed */
  skippedWhileHidden: boolean
}

/**
 * Deal with a float in the content having changed size, or with something
 * having changed size that might have moved a block that's beside a float:
 * if any blocks have lines that no longer fit where they are, leave them to
 * the browser, and to be laid out again once things have settled.
 */
function handleFloatsChanged(root: HTMLElement, last: LastLayout, update: () => void) {
  if (root.clientWidth === 0 || root.hasAttribute(justifiedStaleAttribute)) return;
  const hadStaleBlocks = hasStaleBlocks(root);
  markBlocksWithChangedLineWidthsStale(root, last.floats);
  if (!hasStaleBlocks(root)) return;

  if (!hadStaleBlocks) {
    const hasJustBeenLaidOut = performance.now() - last.staleClearedTime < floatResettleWindowMs;
    last.floatSettleDelayMs = hasJustBeenLaidOut ? Math.min(last.floatSettleDelayMs * 2, maxUpdateDelayMs) : updateDelayMs;
  }
  scheduleUpdate(update, last.floatSettleDelayMs);
}

/**
 * Lay out the blocks inside `rootRef` which are marked as justified blocks,
 * and keep them laid out as the content is resized, as floats in it are
 * resized, and as fonts load. `contentKey` identifies what's rendered inside
 * the root; nothing is laid out while it's null. Returns null until the
 * current content has been laid out, which happens before it's first painted.
 */
export function useJustifiedLayouts(rootRef: RefObject<HTMLElement|null>, contentKey: string|null): JustifiedLayouts|null {
  const [laidOut, setLaidOut] = useState<LaidOutContent|null>(null);
  const lastLayoutRef = useRef<LastLayout>({
    signature: "", laidOut: null, pass: 0, floats: [], staleClearedTime: -Infinity, floatSettleDelayMs: updateDelayMs,
    width: 0, height: 0, skippedWhileHidden: false,
  });
  const floatObserverRef = useRef<FloatObserver|null>(null);

  const layOut = useCallback((firstPass: number) => {
    const root = rootRef.current;
    if (!root || contentKey === null) return;
    const last = lastLayoutRef.current;
    // If the root isn't displayed (as when it's part of a page that's been
    // navigated away from but is still mounted), there's nothing to measure,
    // and the layouts are kept, and redone once it's displayed again
    if (root.clientWidth === 0) {
      last.skippedWhileHidden = true;
      return;
    }
    last.skippedWhileHidden = false;

    for (let pass = firstPass; pass <= maxLayoutPasses; pass++) {
      const contentLayouts = layOutContent(root, false);
      const hasChanged = getLayoutsSignature(contentKey, contentLayouts.layouts) !== last.signature;
      const isUnsettled = hasChanged && pass === maxLayoutPasses;
      const { layouts, floats } = isUnsettled ? layOutContent(root, true) : contentLayouts;
      last.floats = floats;
      if (floatObserverRef.current) {
        observeFloats(floatObserverRef.current, floats);
      }

      if (hasChanged) {
        const newlyLaidOut = { contentKey, layouts };
        last.signature = getLayoutsSignature(contentKey, layouts);
        last.laidOut = newlyLaidOut;
        last.pass = pass;
        setLaidOut(newlyLaidOut);
        return;
      }
      // The layouts are the same as what's rendered. But if the browser was
      // wrapping the text of some of it, then now that it isn't, what's
      // below that has moved.
      if (!clearStale(root)) return;
      last.staleClearedTime = performance.now();
      if (floats.length === 0) return;
    }
  }, [rootRef, contentKey]);

  const update = useCallback(() => layOut(0), [layOut]);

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
    const last = lastLayoutRef.current;
    if (clearStale(root)) {
      last.staleClearedTime = performance.now();
    }
    // Measuring the root makes the browser do layout synchronously, which is
    // slow on a page with a lot of comments, so don't if it won't be used
    if (!enabled) return;
    if (root.clientWidth > 0 || last.signature === "") {
      last.width = root.clientWidth;
      last.height = root.offsetHeight;
    }
    // This also runs when the content is first rendered, before the layouts
    // that were just chosen for it have been
    const isRendered = !!laidOut && laidOut === last.laidOut;
    if (isRendered && last.floats.length > 0 && last.pass < maxLayoutPasses) {
      layOut(last.pass + 1);
    }
  }, [rootRef, enabled, laidOut, layOut]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;
    let floatCheckFrame: number|null = null;

    const checkFloats = () => {
      floatCheckFrame = null;
      handleFloatsChanged(root, lastLayoutRef.current, update);
    };

    const resizeObserver = new ResizeObserver(() => {
      const { width, height, skippedWhileHidden, floats } = lastLayoutRef.current;
      if (root.clientWidth === 0) return;

      if (root.clientWidth !== width) {
        // The lines we chose no longer fit, so let the browser wrap the text
        // until we've chosen new ones. That changes the root's height, which
        // a ResizeObserver callback mustn't do to what it's observing, so
        // it's left for the next frame.
        requestAnimationFrame(() => root.setAttribute(justifiedStaleAttribute, ""));
        scheduleUpdate(update);
        return;
      }
      if (root.offsetHeight !== height || skippedWhileHidden) {
        // Something inside has changed size, like an image loading, or a
        // font loaded while the root wasn't displayed
        scheduleUpdate(update);
      }
      // A float has changed size, or something has that might have moved a
      // block that's beside one. The lines of the blocks beside floats might
      // no longer fit, which is likewise left for the next frame to deal with.
      if (floats.length > 0 && floatCheckFrame === null) {
        floatCheckFrame = requestAnimationFrame(checkFloats);
      }
    });
    resizeObserver.observe(root);
    const floatObserver = { observer: resizeObserver, observed: new Set<Element>() };
    observeFloats(floatObserver, lastLayoutRef.current.floats);
    floatObserverRef.current = floatObserver;

    return () => {
      resizeObserver.disconnect();
      floatObserverRef.current = null;
      if (floatCheckFrame !== null) cancelAnimationFrame(floatCheckFrame);
      pendingUpdates.delete(update);
    };
  }, [rootRef, enabled, update]);

  return (laidOut && laidOut.contentKey === contentKey) ? laidOut.layouts : null;
}
