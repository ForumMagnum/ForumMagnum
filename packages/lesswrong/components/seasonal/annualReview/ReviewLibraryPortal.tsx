import React, { useEffect, useState } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useTracking } from '@/lib/analyticsEvents';
import { REVIEW_YEAR } from '@/lib/reviewUtils';
import { getLibraryDestination, isPlainClick, useEnterLibraryGame, zoomFromClick } from './ReviewLibraryExplore';

const LINGER_MS = 5000;
const OPEN_MS = 1100;
const invitation = '...visit the library';
function letterDelayMs(index: number) {
  return (OPEN_MS * .6) + (index * 70);
}

interface PortalSite {
  x: number
  y: number
  floor: number | 'basement'
  panel: HTMLElement | null
}

const styles = defineStyles('ReviewLibraryPortal', (theme: ThemeType) => {
  const gold = (percent: number) => `color-mix(in srgb, ${theme.palette.review.winner} ${percent}%, transparent)`;
  const blue = (percent: number) => `color-mix(in srgb, ${theme.palette.link.color} ${percent}%, transparent)`;
  const paper = theme.palette.panelBackground.default;
  const paperGlow = `0 0 2px ${paper}, 0 0 6px ${paper}, 0 0 14px ${paper}`;
  const reducedMotion = '@media (prefers-reduced-motion: reduce)';
  return {
    portal: {
      position: 'absolute', zIndex: 4, transform: 'translate(-50%, -42px)',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      textDecoration: 'none', color: theme.palette.text.primary,
      '&:hover $doorway, &:focus-visible $doorway': { filter: 'brightness(1.12) saturate(1.35)' },
      '&:focus-visible': { outline: 'none' },
      '&:focus-visible $doorway': { boxShadow: `0 0 0 2px ${paper}, 0 0 0 4px ${theme.palette.review.winner}` },
    },
    doorway: {
      position: 'relative', width: 64, height: 84, borderRadius: '50%',
      transition: 'filter 300ms ease-out',
      animation: `$reviewLibraryPortalOpen ${OPEN_MS}ms cubic-bezier(.2, .9, .3, 1.15) both`,
      '&::before': {
        content: '""', position: 'absolute', left: -17, top: -7, width: 98, height: 98, borderRadius: '50%',
        background: `conic-gradient(from 0deg, ${gold(95)}, ${blue(55)}, ${gold(10)}, ${gold(80)}, ${blue(70)}, ${gold(20)}, ${gold(95)})`,
        filter: 'blur(5px)',
        animation: '$reviewLibraryPortalHaloSpin 5s linear infinite',
      },
      '&::after': {
        content: '""', position: 'absolute', inset: 4, borderRadius: '50%',
        background: `radial-gradient(closest-side, ${paper} 0%, ${paper} 18%, ${theme.palette.panelBackground.reviewGold} 60%, ${gold(70)} 88%, ${theme.palette.review.winner} 100%)`,
        boxShadow: `inset 0 0 12px ${gold(90)}, 0 0 18px ${gold(60)}`,
        animation: '$reviewLibraryPortalBreathe 2.6s ease-in-out infinite',
      },
      [reducedMotion]: { animation: 'none', '&::before, &::after': { animation: 'none' } },
    },
    swirl: {
      position: 'absolute', inset: 8, zIndex: 1, borderRadius: '50%',
      background: `repeating-conic-gradient(from 0deg, ${blue(40)} 0deg 14deg, transparent 14deg 40deg)`,
      maskImage: `radial-gradient(closest-side, transparent 18%, ${theme.palette.text.alwaysBlack} 55%, transparent 100%)`,
      animation: '$reviewLibraryPortalSpin 9s linear infinite reverse',
      [reducedMotion]: { animation: 'none' },
    },
    words: {
      marginTop: 12, whiteSpace: 'pre',
      font: `italic 14px/1.2 ${theme.palette.fonts.serifStack}`, letterSpacing: '.02em',
      textShadow: paperGlow,
    },
    letter: {
      display: 'inline-block', opacity: 0,
      animation: '$reviewLibraryPortalLetter 420ms ease-out both',
      [reducedMotion]: { animation: 'none', opacity: 1 },
    },
    '@keyframes reviewLibraryPortalOpen': {
      '0%': { opacity: 0, transform: 'scale(0, .1) rotate(-30deg)' },
      '40%': { opacity: 1, transform: 'scale(.35, 1) rotate(-8deg)' },
      '100%': { opacity: 1, transform: 'scale(1) rotate(0deg)' },
    },
    '@keyframes reviewLibraryPortalSpin': {
      to: { transform: 'rotate(1turn)' },
    },
    '@keyframes reviewLibraryPortalHaloSpin': {
      from: { transform: 'scaleX(.8) rotate(0turn)' },
      to: { transform: 'scaleX(.8) rotate(1turn)' },
    },
    '@keyframes reviewLibraryPortalBreathe': {
      '0%, 100%': { opacity: .88, transform: 'scale(.97)' },
      '50%': { opacity: 1, transform: 'scale(1.02)' },
    },
    '@keyframes reviewLibraryPortalLetter': {
      from: { opacity: 0, filter: 'blur(3px)', transform: 'translateY(4px)' },
      to: { opacity: 1, filter: 'blur(0)', transform: 'none' },
    },
  };
});

function parseFloor(floor: string): number | 'basement' {
  if (floor === 'basement') return floor;
  const year = Number(floor);
  if (!Number.isInteger(year)) throw new Error(`The Review library has no floor called "${floor}".`);
  return year;
}

function siteBeneath(pointer: PointerEvent, rail: HTMLElement): PortalSite {
  const beneath = document.elementsFromPoint(pointer.clientX, pointer.clientY);
  const floor = beneath.map(element => element.closest('[data-court-floor]')).find(element => element !== null)?.getAttribute('data-court-floor');
  const panel = beneath.map(element => element.closest('[data-court-panel]')).find(element => element instanceof HTMLElement);
  const {left, top} = rail.getBoundingClientRect();
  return {
    x: pointer.clientX - left,
    y: pointer.clientY - top,
    floor: floor ? parseFloor(floor) : REVIEW_YEAR,
    panel: panel instanceof HTMLElement ? panel : null,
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
  const enter = useEnterLibraryGame();
  const href = getLibraryDestination(site.floor);
  const { captureEvent } = useTracking({eventType: "linkClicked", eventProps: {to: href, portal: true}});
  function onClick(event: React.MouseEvent<HTMLAnchorElement>) {
    captureEvent(undefined, {buttonPressed: event.button});
    if (!isPlainClick(event)) return;
    event.preventDefault();
    enter(href, site.panel ? zoomFromClick(site.panel, event) : undefined);
  }
  return <a href={href} className={classes.portal} style={{left: site.x, top: site.y}} onClick={onClick}
    aria-haspopup="dialog" aria-label="Visit the library">
    <span className={classes.doorway} aria-hidden="true"><span className={classes.swirl} /></span>
    <span className={classes.words} aria-hidden="true">
      {[...invitation].map((letter, index) =>
        <span key={index} className={classes.letter} style={{animationDelay: `${letterDelayMs(index)}ms`}}>{letter}</span>)}
    </span>
  </a>;
}
