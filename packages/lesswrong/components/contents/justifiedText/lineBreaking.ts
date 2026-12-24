/**
 * Knuth and Plass's algorithm for breaking a paragraph into lines, as used by
 * TeX. Rather than filling each line in turn, it chooses all of a paragraph's
 * breaks together, to minimize how much the spaces have to be stretched or
 * shrunk over the paragraph as a whole.
 *
 * A paragraph is a list of items: boxes (things with a width, like words),
 * glue (spaces, which can stretch and shrink), and penalties (places where a
 * line may end other than at a space, at a cost). A line can end at a glue
 * which follows a box, or at a penalty.
 */

export interface LineBox {
  type: "box"
  width: number
}

export interface LineGlue {
  type: "glue"
  width: number
  /** How much wider the glue can get. Infinity for glue that fills out the rest of a line. */
  stretch: number
  shrink: number
}

export interface LinePenalty {
  type: "penalty"
  /** Width added to the line if it ends here (eg of a hyphen) */
  width: number
  /** Cost of ending a line here. See `forcedBreakPenalty` and `forbiddenBreakPenalty`. */
  penalty: number
  /** Ending two lines in a row at flagged penalties costs extra. Used for hyphens. */
  flagged: boolean
}

export type LineItem = LineBox | LineGlue | LinePenalty;

/** A line must end at a penalty this low */
export const forcedBreakPenalty = -10000;
/** A line can't end at a penalty this high */
export const forbiddenBreakPenalty = 10000;

/** The width available to each of a paragraph's lines */
export interface LineWidths {
  /** The widths of the paragraph's first lines, where they differ from the rest (eg an indented first line) */
  leading: number[]
  /** The width of every line after those */
  rest: number
}

export function getLineWidth(widths: LineWidths, lineIndex: number): number {
  return widths.leading[lineIndex] ?? widths.rest;
}

export interface LineBreakOptions {
  lineWidths: LineWidths
  /**
   * The highest badness a line may have. A line stretched by all of its
   * glue's stretch has badness 100. If Infinity, any line that fits will do.
   */
  tolerance: number
  /** Stretch that every line is taken to have in addition to its glue's, for a last-resort attempt */
  emergencyStretch: number
}

export interface BrokenLine {
  /** Index of the item (a glue or a penalty) that the line ends at */
  endIndex: number
  /**
   * How far the line's glue is stretched (if positive) or shrunk (if
   * negative), as a fraction of the stretch or shrink it has
   */
  ratio: number
}

// TeX's defaults
const linePenalty = 10;
const mismatchedFitnessDemerits = 10000;
const consecutiveFlaggedDemerits = 10000;
const flaggedBeforeLastLineDemerits = 5000;

/**
 * The paragraph's last line is charged for being shorter than this fraction
 * of its width, so that it avoids ending with a word or two on a line of
 * their own. This isn't part of TeX.
 */
const lastLineTargetFraction = 0.25;
const shortLastLinePenalty = 300;

/** Totals over all the items before some point in the paragraph */
interface RunningTotals {
  width: number
  stretch: number
  shrink: number
  /** How many glue items with infinite stretch there are */
  fills: number
}

/** A place where a line could end, reached by the best sequence of earlier breaks that leads to it */
interface Breakpoint {
  /** Index of the item the line ends at, or -1 for the start of the paragraph */
  index: number
  /** How many lines end at or before this breakpoint */
  line: number
  fitness: number
  ratio: number
  flagged: boolean
  /** Totals before the start of the line that follows this breakpoint */
  before: RunningTotals
  demerits: number
  previous: Breakpoint|null
}

function getFitnessClass(ratio: number): number {
  if (ratio < -0.5) return 0;
  if (ratio <= 0.5) return 1;
  if (ratio <= 1) return 2;
  return 3;
}

function addGlue(totals: RunningTotals, glue: LineGlue) {
  totals.width += glue.width;
  totals.shrink += glue.shrink;
  if (glue.stretch === Infinity) {
    totals.fills++;
  } else {
    totals.stretch += glue.stretch;
  }
}

/**
 * The totals at the start of the line that follows a break at `index`: glue
 * and penalties that would be at the start of that line are dropped, so it
 * starts at the next box.
 */
function getTotalsAfterBreak(items: LineItem[], index: number, totals: RunningTotals): RunningTotals {
  const after = { ...totals };
  for (let i = index; i < items.length; i++) {
    const item = items[i];
    if (item.type === "glue") {
      addGlue(after, item);
    } else if (item.type === "box" || (item.penalty <= forcedBreakPenalty && i > index)) {
      break;
    }
  }
  return after;
}

/**
 * Break a paragraph into lines. The items must end with a forced break.
 * Returns null if there's no way to do it in which every line fits and is
 * within tolerance.
 */
export function breakLines(items: LineItem[], options: LineBreakOptions): BrokenLine[]|null {
  const { lineWidths, tolerance, emergencyStretch } = options;
  const lastIndex = items.length - 1;
  const totals: RunningTotals = { width: 0, stretch: 0, shrink: 0, fills: 0 };

  let active: Breakpoint[] = [{
    index: -1, line: 0, fitness: 1, ratio: 0, flagged: false,
    before: { ...totals }, demerits: 0, previous: null,
  }];

  for (let index = 0; index <= lastIndex; index++) {
    const item = items[index];
    if (item.type === "box") {
      totals.width += item.width;
      continue;
    }

    const canEndLineHere = item.type === "glue"
      ? items[index - 1]?.type === "box"
      : item.penalty < forbiddenBreakPenalty;

    if (canEndLineHere) {
      const isForced = item.type === "penalty" && item.penalty <= forcedBreakPenalty;
      const penalty = item.type === "penalty" ? item.penalty : 0;
      const flagged = item.type === "penalty" && item.flagged;
      const endWidth = item.type === "penalty" ? item.width : 0;
      const isLastLine = index === lastIndex;

      // The best way to end a line here, for each fitness class. While the
      // lines that follow have differing widths, also for each number of
      // lines so far.
      const best = new Map<number, Breakpoint>();
      const stillActive: Breakpoint[] = [];

      for (const start of active) {
        const lineLength = totals.width - start.before.width + endWidth;
        const available = getLineWidth(lineWidths, start.line);
        const adjustment = available - lineLength;
        const hasFill = totals.fills > start.before.fills;
        const flexibility = adjustment > 0
          ? totals.stretch - start.before.stretch + emergencyStretch
          : totals.shrink - start.before.shrink;
        const ratio = (adjustment === 0 || (adjustment > 0 && hasFill)) ? 0 : adjustment / flexibility;

        // Once a line starting from `start` is too long to fit, adding more
        // to it won't help
        const tooLong = ratio < -1;
        if (!tooLong && !isForced) {
          stillActive.push(start);
        }
        if (tooLong) continue;

        const badness = 100 * (Math.abs(ratio) ** 3);
        if (badness > tolerance) continue;

        const fitness = getFitnessClass(ratio);
        const shortfall = isLastLine ? Math.max(0, 1 - (lineLength / (available * lastLineTargetFraction))) : 0;
        const lineDemerits = ((linePenalty + badness) ** 2)
          + (isForced ? 0 : Math.sign(penalty) * (penalty ** 2))
          + (flagged && start.flagged ? consecutiveFlaggedDemerits : 0)
          + (isLastLine && start.flagged ? flaggedBeforeLastLineDemerits : 0)
          + (Math.abs(fitness - start.fitness) > 1 ? mismatchedFitnessDemerits : 0)
          + ((shortLastLinePenalty * shortfall) ** 2);
        const demerits = start.demerits + lineDemerits;

        const line = start.line + 1;
        const key = (Math.min(line, lineWidths.leading.length) * 4) + fitness;
        const bestSoFar = best.get(key);
        if (!bestSoFar || demerits < bestSoFar.demerits) {
          best.set(key, { index, line, fitness, ratio, flagged, before: totals, demerits, previous: start });
        }
      }

      if (best.size > 0) {
        const before = getTotalsAfterBreak(items, index, totals);
        for (const breakpoint of best.values()) {
          breakpoint.before = before;
          stillActive.push(breakpoint);
        }
      }

      active = stillActive;
      if (active.length === 0) return null;
    }

    if (item.type === "glue") {
      addGlue(totals, item);
    }
  }

  const finalBreakpoints = active.filter(breakpoint => breakpoint.index === lastIndex);
  if (finalBreakpoints.length === 0) return null;
  const best = finalBreakpoints.reduce((a, b) => (b.demerits < a.demerits ? b : a));

  const lines: BrokenLine[] = [];
  for (let breakpoint: Breakpoint|null = best; breakpoint && breakpoint.index >= 0; breakpoint = breakpoint.previous) {
    lines.unshift({ endIndex: breakpoint.index, ratio: breakpoint.ratio });
  }
  return lines;
}
