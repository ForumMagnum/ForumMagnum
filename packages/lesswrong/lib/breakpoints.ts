/**
 * The width of each breakpoint. xs, sm, md, lg and xl each start a range of
 * widths that runs up to the next of them, eg sm covers [600, 960). tiny and
 * smallish are from an older set of breakpoints: they are single widths, and
 * don't divide those ranges up any further.
 */
const values = {
  xs: 0,
  sm: 600,
  md: 960,
  lg: 1280,
  xl: 1920,

  tiny: 400,
  smallish: 715,
};

declare global {
  type BreakpointName = keyof typeof values;
}

const downUpperBounds: Record<Exclude<BreakpointName, 'xl'>, number> = {
  xs: values.sm,
  sm: values.md,
  md: values.lg,
  lg: values.xl,

  tiny: values.tiny,
  smallish: values.smallish,
};

function up(breakpoint: BreakpointName|number): string {
  const minWidth = typeof breakpoint === 'number' ? breakpoint : values[breakpoint];
  return `@media (min-width:${minWidth}px)`;
}

/**
 * Down is *inclusive* of the range that a breakpoint starts - down('sm') will
 * go up to the md breakpoint. tiny and smallish don't start a range, so down
 * of those goes up to the breakpoint itself, as it does for a number of
 * pixels: down('smallish') and down(715) both match widths below 715.
 *
 * @media is inclusive at both ends, so the bound is shifted by a fraction of
 * a pixel to keep down(x) from overlapping with up(x).
 */
function down(breakpoint: BreakpointName|number): string {
  if (breakpoint === 'xl') {
    return up('xs');
  }
  const upperBound = typeof breakpoint === 'number' ? breakpoint : downUpperBounds[breakpoint];
  return `@media (max-width:${upperBound - 0.05}px)`;
}

export const breakpoints = { values, up, down };
