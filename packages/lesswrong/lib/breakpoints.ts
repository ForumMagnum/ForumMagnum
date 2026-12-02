const breakpointNames = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

declare global {
  type BreakpointName = typeof breakpointNames[number];
}

/** The width at which each breakpoint starts, eg sm covers [600, 960) */
const values: Record<BreakpointName, number> = {
  xs: 0,
  sm: 600,
  md: 960,
  lg: 1280,
  xl: 1920,
};

function up(breakpoint: BreakpointName|number): string {
  const minWidth = typeof breakpoint === 'number' ? breakpoint : values[breakpoint];
  return `@media (min-width:${minWidth}px)`;
}

/**
 * Down is *inclusive* of a named breakpoint - down('sm') will go up to the md
 * breakpoint. Given a number of pixels, it matches widths below that number.
 *
 * @media is inclusive at both ends, so the bound is shifted by a fraction of
 * a pixel to keep down(x) from overlapping with up(x).
 */
function down(breakpoint: BreakpointName|number): string {
  if (breakpoint === 'xl') {
    return up('xs');
  }
  const upperBound = typeof breakpoint === 'number'
    ? breakpoint
    : values[breakpointNames[breakpointNames.indexOf(breakpoint) + 1]];
  return `@media (max-width:${upperBound - 0.05}px)`;
}

export const breakpoints = { values, up, down };
