import React, { useEffect, useId, useState } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useTracking } from '@/lib/analyticsEvents';
import { REVIEW_YEAR } from '@/lib/reviewUtils';
import { locateCourtFloor } from './ReviewLibraryPainting';
import { getLibraryDestination, isPlainClick, useEnterLibraryGame, zoomFromClick } from './ReviewLibraryExplore';

const LINGER_MS = 5000;
const SEAM_MS = 1000;
const TEAR_MS = 4000;
const LETTERS_BEGIN_MS = 3700;
const LETTER_MS = 65;
const invitation = '...visit the library';
const flourishBeginsMs = LETTERS_BEGIN_MS + (invitation.length * LETTER_MS);

interface PortalSite {
  x: number
  y: number
  floor: number | 'basement'
  panel: HTMLElement | null
}

type Point = [x: number, y: number];

const TEAR_LENGTH = 132;
const TEAR_TOP = -66;
const TEAR_STEPS = 30;

function grain(index: number, seed: number) {
  const value = Math.sin((index * 12.9898) + (seed * 78.233)) * 43758.5453;
  return ((value - Math.floor(value)) * 2) - 1;
}

const seam: Point[] = Array.from({length: TEAR_STEPS + 1}, (_, index) => {
  const along = index / TEAR_STEPS;
  const y = TEAR_TOP + (along * TEAR_LENGTH);
  return [(3.5 * Math.sin(along * 5.2)) + (along * 2) + (grain(index, 1) * .9), y];
});

function halfWidth(index: number) {
  const along = index / TEAR_STEPS;
  return 21 * Math.pow(Math.sin(Math.PI * along), .85) * (1 - (.25 * along));
}

function tearEdge(side: 1 | -1, fray: number): Point[] {
  const lean = side === 1 ? .88 : 1.12;
  return seam.map(([x, y], index) => {
    const tip = index === 0 || index === TEAR_STEPS;
    if (tip) return [x, y + (index === 0 ? -fray : fray)];
    const ragged = grain(index, side === 1 ? 2 : 3) * 2.4 * Math.sqrt(halfWidth(index) / 21);
    const fibers = fray * (1 + (.55 * grain(index, side === 1 ? 4 : 5)));
    return [x + (side * ((halfWidth(index) * lean) + ragged + fibers)), y];
  });
}

function polyline(points: Point[]) {
  return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
}

function tearOutline(fray: number) {
  return polyline([...tearEdge(1, fray), ...tearEdge(-1, fray).reverse().slice(1, -1)]) + ' Z';
}

const holePath = tearOutline(0);
const rimPath = tearOutline(1.7);
const seamPath = polyline(seam);

const hatching = ([1, -1] as const).flatMap(side => tearEdge(side, 3).flatMap(([x, y], index) => {
  const presence = grain(index, side === 1 ? 6 : 7);
  if (index < 4 || index > TEAR_STEPS - 3 || presence < (side === 1 ? -.5 : .1)) return [];
  const depth = halfWidth(index) / 21;
  const start = x + (side * (1 + (Math.abs(grain(index, 8)) * 2)));
  const length = (3 + ((presence + 1) * 3)) * depth;
  return [polyline([[start, y], [start + (side * length * .6), y - (length * .8)]])];
}));

const shelves = [
  'M-15 46 L-15 -6 Q-15 -26 0 -32 Q15 -26 15 -6 L15 46',
  'M-11 46 L-11 -4 Q-11 -20 0 -25 Q11 -20 11 -4 L11 46',
  'M-11 6 L11 6', 'M-11 20 L11 20', 'M-11 34 L11 34',
  ...[-9, -6.5, -4, -1, 1.5, 4.5, 7, 9].map(x => `M${x} ${8 + (Math.abs(x) % 3)} L${x} 19`),
  ...[-8.5, -5, -2.5, 3, 6, 8.5].map(x => `M${x} ${22 + (Math.abs(x) % 2)} L${x} 33`),
];

const motes = [[-6, 30, 0], [5, 18, 1.1], [-2, 40, 2.3], [8, 34, 3.2], [-9, 12, 1.7], [2, 4, .6]];

const tearOrigin = `0px ${TEAR_TOP}px`;

const styles = defineStyles('ReviewLibraryPortal', (theme: ThemeType) => {
  const ink = `color-mix(in srgb, ${theme.palette.text.primary} 82%, ${theme.palette.review.winner})`;
  const sepia = theme.palette.review.winner;
  const lamp = theme.palette.panelBackground.reviewGold;
  const paper = 'var(--page-background)';
  const depths = theme.palette.text.alwaysBlack;
  const paperGlow = `0 0 2px ${paper}, 0 0 6px ${paper}, 0 0 12px ${paper}`;
  const reducedMotion = '@media (prefers-reduced-motion: reduce)';
  const drawn = (delayMs: number, durationMs: number) => ({
    strokeDasharray: 1, strokeDashoffset: 0,
    animation: `$reviewLibraryPortalDraw ${durationMs}ms cubic-bezier(.45, .05, .35, 1) ${delayMs}ms both`,
  });
  return {
    portal: {
      position: 'absolute', zIndex: 4, transform: 'translate(-50%, -85px)',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      textDecoration: 'none', color: ink,
      '&:hover $beyond, &:focus-visible $beyond': { filter: 'brightness(1.3) saturate(1.15)' },
      '&:focus-visible': { outline: 'none' },
      '&:focus-visible $edge': { strokeWidth: 1.3 },
      [reducedMotion]: { '& *': { animation: 'none !important' }, '& $mote': { display: 'none' } },
    },
    tear: { display: 'block', width: 120, height: 170, overflow: 'visible' },
    stain: {
      fill: sepia, opacity: .5, mixBlendMode: 'multiply', transformBox: 'fill-box', transformOrigin: '50% 30%',
      animation: `$reviewLibraryPortalStain 3200ms cubic-bezier(.2, .6, .3, 1) 400ms both`,
    },
    seam: {
      fill: 'none', stroke: ink, strokeWidth: 1, strokeLinecap: 'round', strokeLinejoin: 'round',
      ...drawn(0, SEAM_MS),
    },
    opening: {
      transformBox: 'view-box', transformOrigin: tearOrigin,
      animation: `$reviewLibraryPortalTear ${TEAR_MS}ms ${SEAM_MS * .7}ms both`,
    },
    rim: { fill: paper },
    beyond: { transition: 'filter 500ms ease-out' },
    depths: { fill: depths, opacity: .9 },
    depthsStop: { stopColor: depths },
    lampStop: { stopColor: lamp },
    glowStop: { stopColor: sepia },
    lamplight: {
      animation: `$reviewLibraryPortalKindle 2600ms ease-in ${SEAM_MS + 1200}ms both`,
    },
    shelves: {
      fill: 'none', stroke: lamp, strokeWidth: .6, strokeLinecap: 'round', opacity: .9,
      '& path': drawn(SEAM_MS + 1600, 1400),
    },
    mote: {
      fill: lamp, opacity: 0,
      animation: '$reviewLibraryPortalMote 3.8s ease-in-out infinite',
    },
    undercut: { fill: 'none', stroke: depths, strokeWidth: 6, opacity: .6 },
    edge: {
      fill: 'none', stroke: ink, strokeWidth: .7, strokeLinejoin: 'round',
      transition: 'stroke-width 200ms',
    },
    fibers: { fill: 'none', stroke: ink, strokeWidth: .35, strokeLinejoin: 'round', opacity: .45 },
    hatch: {
      fill: 'none', stroke: ink, strokeWidth: .6, strokeLinecap: 'round', opacity: .8,
      strokeDasharray: 1, strokeDashoffset: 0,
      animation: '$reviewLibraryPortalDraw 220ms ease-out both',
    },
    words: {
      position: 'relative', marginTop: -10, whiteSpace: 'pre',
      font: `italic 14px/1.2 ${theme.palette.fonts.serifStack}`, letterSpacing: '.03em',
      textShadow: paperGlow,
    },
    letter: {
      display: 'inline-block',
      animation: '$reviewLibraryPortalInk 560ms cubic-bezier(.2, .7, .3, 1) both',
    },
    flourish: {
      position: 'absolute', left: '8%', top: '100%', width: '84%', height: 8, overflow: 'visible',
      '& path': { fill: 'none', stroke: ink, strokeWidth: .7, strokeLinecap: 'round', ...drawn(flourishBeginsMs, 800) },
    },
    '@keyframes reviewLibraryPortalDraw': {
      from: { strokeDashoffset: 1 },
    },
    '@keyframes reviewLibraryPortalStain': {
      from: { opacity: 0, transform: 'scale(.1, .4)' },
    },
    '@keyframes reviewLibraryPortalTear': {
      '0%': { transform: 'scale(.05, 0)', animationTimingFunction: 'cubic-bezier(.4, 0, .6, 1)' },
      '12%': { transform: 'scale(.06, .42)', animationTimingFunction: 'linear' },
      '16%': { transform: 'scale(.06, .45)', animationTimingFunction: 'cubic-bezier(.5, 0, .3, 1)' },
      '30%': { transform: 'scale(.09, 1)', animationTimingFunction: 'linear' },
      '36%': { transform: 'scale(.1, 1)', animationTimingFunction: 'cubic-bezier(.7, 0, .15, 1)' },
      '48%': { transform: 'scale(.38, 1)', animationTimingFunction: 'linear' },
      '56%': { transform: 'scale(.4, 1)', animationTimingFunction: 'cubic-bezier(.7, 0, .15, 1)' },
      '72%': { transform: 'scale(.8, 1)', animationTimingFunction: 'linear' },
      '78%': { transform: 'scale(.81, 1)', animationTimingFunction: 'cubic-bezier(.4, 0, .2, 1)' },
      '100%': { transform: 'scale(1, 1)' },
    },
    '@keyframes reviewLibraryPortalKindle': {
      from: { opacity: .05 },
    },
    '@keyframes reviewLibraryPortalMote': {
      '0%': { opacity: 0, transform: 'translateY(0)' },
      '30%': { opacity: .9 },
      '100%': { opacity: 0, transform: 'translateY(-40px)' },
    },
    '@keyframes reviewLibraryPortalInk': {
      from: { opacity: 0, filter: 'blur(2.5px)', transform: 'scale(1.35) translateY(1px)' },
      '45%': { opacity: .9, filter: 'blur(.6px)' },
    },
  };
});

function siteBeneath(pointer: PointerEvent, rail: HTMLElement): PortalSite {
  const location = locateCourtFloor(rail, pointer.clientX, pointer.clientY);
  const {left, top} = rail.getBoundingClientRect();
  return {
    x: pointer.clientX - left,
    y: pointer.clientY - top,
    floor: location?.floor ?? REVIEW_YEAR,
    panel: location?.panel ?? null,
  };
}

export function useLingeringPortal(rail: React.RefObject<HTMLElement|null>, suspended: boolean) {
  const [site, setSite] = useState<PortalSite | null>(null);

  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    if (suspended) {
      setSite(null);
      return;
    }
    let pointer: PointerEvent | null = null;
    let lingering: number | undefined;
    let open = false;

    const stopLingering = () => {
      window.clearTimeout(lingering);
      lingering = undefined;
    };
    const openPortal = () => {
      lingering = undefined;
      if (!pointer) return;
      open = true;
      setSite(siteBeneath(pointer, node));
    };

    const events = new AbortController();
    const options = {signal: events.signal};
    node.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      pointer = event;
      const overExhibit = event.target instanceof Element && event.target.closest('[data-review-library-exhibit]') !== null;
      if (open || overExhibit) {
        stopLingering();
      } else {
        lingering ??= window.setTimeout(openPortal, LINGER_MS);
      }
    }, options);
    node.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      pointer = null;
      open = false;
      stopLingering();
      setSite(null);
    }, options);
    return () => {
      events.abort();
      stopLingering();
    };
  }, [rail, suspended]);

  return site;
}

export function ReviewLibraryPortal({site}: {site: PortalSite}) {
  const classes = useStyles(styles);
  const id = useId();
  const enter = useEnterLibraryGame();
  const href = getLibraryDestination(site.floor);
  const { captureEvent } = useTracking({eventType: "linkClicked", eventProps: {to: href, portal: true}});
  function onClick(event: React.MouseEvent<HTMLAnchorElement>) {
    captureEvent(undefined, {buttonPressed: event.button});
    if (!isPlainClick(event)) return;
    event.preventDefault();
    enter(href, site.panel ? zoomFromClick(site.panel, event) : undefined);
  }
  const ids = {hole: `${id}-hole`, lamp: `${id}-lamp`, fibers: `${id}-fibers`, bleed: `${id}-bleed`};
  return <a href={href} className={classes.portal} style={{left: site.x, top: site.y}} onClick={onClick}
    aria-haspopup="dialog" aria-label="Visit the library">
    <svg className={classes.tear} viewBox="-60 -85 120 170" aria-hidden="true">
      <defs>
        <clipPath id={ids.hole}><path className={classes.opening} d={holePath} /></clipPath>
        <radialGradient id={ids.lamp} cx="50%" cy="68%" r="60%">
          <stop offset="0%" className={classes.lampStop} />
          <stop offset="30%" className={classes.glowStop} stopOpacity={.75} />
          <stop offset="100%" className={classes.depthsStop} stopOpacity={.92} />
        </radialGradient>
        <filter id={ids.fibers} x="-40%" y="-10%" width="180%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves={2} seed={7} />
          <feDisplacementMap in="SourceGraphic" scale={2.6} xChannelSelector="R" yChannelSelector="G" />
          <feDropShadow dx={.4} dy={1} stdDeviation={.9} floodOpacity={.3} />
        </filter>
        <filter id={ids.bleed} x="-50%" y="-30%" width="200%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves={3} seed={3} />
          <feDisplacementMap in="SourceGraphic" scale={16} xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation={2.5} />
        </filter>
      </defs>
      <ellipse className={classes.stain} cx={1} cy={0} rx={32} ry={74} filter={`url("#${ids.bleed}")`} />
      <path className={classes.seam} d={seamPath} pathLength={1} />
      <g className={classes.opening}>
        <path className={classes.rim} d={rimPath} filter={`url("#${ids.fibers}")`} />
        <path className={classes.fibers} d={rimPath} />
      </g>
      <g className={classes.beyond} clipPath={`url("#${ids.hole}")`}>
        <rect className={classes.depths} x={-30} y={-70} width={60} height={140} />
        <rect x={-30} y={-70} width={60} height={140} fill={`url("#${ids.lamp}")`} className={classes.lamplight} />
        <g className={classes.shelves}>{shelves.map(shelf => <path key={shelf} d={shelf} pathLength={1} />)}</g>
        {motes.map(([x, y, delay]) =>
          <circle key={delay} className={classes.mote} cx={x} cy={y} r={.8} style={{animationDelay: `${SEAM_MS + 2200 + (delay * 1000)}ms`}} />)}
        <path className={classes.undercut} d={holePath} />
      </g>
      <path className={classNames(classes.opening, classes.edge)} d={holePath} />
      {hatching.map((stroke, index) =>
        <path key={index} className={classes.hatch} d={stroke} pathLength={1}
          style={{animationDelay: `${SEAM_MS + 2400 + (index * 60)}ms`}} />)}
    </svg>
    <span className={classes.words} aria-hidden="true">
      {[...invitation].map((letter, index) =>
        <span key={index} className={classes.letter} style={{animationDelay: `${LETTERS_BEGIN_MS + (index * LETTER_MS)}ms`}}>{letter}</span>)}
      <svg className={classes.flourish} viewBox="0 0 100 8" preserveAspectRatio="none">
        <path d="M2 4 C 20 1, 34 7, 50 4 S 82 1, 98 5" pathLength={1} />
      </svg>
    </span>
  </a>;
}
