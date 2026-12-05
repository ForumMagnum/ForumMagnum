import React from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { Link } from '@/lib/reactRouterWrapper';
import { REVIEW_YEAR, reviewPostPath } from '@/lib/reviewUtils';
import { foundationSourceWidth, watercolorCourtFoundations } from './watercolorCourtFoundations';
import WatercolorCourtEntrances, { CourtStairWashes } from './WatercolorCourtEntrances';
import { courtBandStyle, watercolorCourtsPainting, type PaintedBounds, type PaintedFloor } from './watercolorCourtsPainting';
import { libraryFloors } from './reviewLibraryExhibits';
import { PaintedYearEntrance, PaintedYearLink, ReviewLibraryExhibitLink } from './ReviewLibraryExhibitLink';
import { ReviewLibraryExplore } from './ReviewLibraryExplore';
import type { ReviewParticipation } from './WatercolorCourtEntrances';

interface PaintedPanel {
  imagePath: string
  width: number
  height: number
  alt: string
  floors: PaintedFloor[]
}

const cloudinaryArt = 'https://res.cloudinary.com/lesswrong-2-0/image/upload';
const artFiles = {
  tower: 'v1796290805/lexical_client_uploads/skeb9czrazhsjlye0gba.webp',
  resting: '/annual-review/2025/painted-resting-library.webp',
  floorWash: 'v1796290793/lexical_client_uploads/hz8u5qlz51z8evsr3cer.webp',
  foundations: 'v1796293626/lexical_client_uploads/b7wmfmlgrrp8vkf9jbzt.webp',
};

export const REVIEW_LIBRARY_MIN_WIDTH = 1200;

const foundationImageSize = {width: 1100, height: 3388};
const foundationPictureWidth = 100 * foundationSourceWidth / watercolorCourtFoundations.width;
const paintedFloors = [...watercolorCourtsPainting.floors, ...watercolorCourtFoundations.floors];
const CURRENT_YEAR = REVIEW_YEAR + 1;
const fadeTiming = '2s ease-in-out';
const hoverFadeTiming = '667ms ease-in-out';
const crossfadeTransition = `opacity ${hoverFadeTiming}`;
function highlightedWash(year: PaintedFloor['year']) {
  return year === 'basement' ? year : Math.min(year, REVIEW_YEAR);
}
const activeFloorWash = {visibility: 'visible', opacity: 1, transitionDelay: '0s'};

const styles = defineStyles('ReviewLibraryPainting', theme => {
  const opaque = theme.palette.text.alwaysBlack;
  const focusReveal = 'var(--review-library-focus-reveal)';
  const focusMidtone = `color-mix(in srgb, ${opaque} calc(94% + .06 * ${focusReveal}), transparent)`;
  const focusEdge = `color-mix(in srgb, ${opaque} calc(76% + .24 * ${focusReveal}), transparent)`;
  const restingFocusFade = `radial-gradient(ellipse 94% 88% at 78% 38%, ${opaque} 52%, ${focusMidtone} 80%, ${focusEdge} 100%)`;
  const foundationEdgeFade = `linear-gradient(to right, transparent, ${opaque} calc(9% + 100px))`;
  return {
    library: {
      position: 'relative', top: -50, marginBottom: -50, overflowX: 'clip',
      '--review-library-hover-highlight': '0',
      '--review-library-focus-reveal': '0%',
      '--review-library-resting-focus': restingFocusFade,
      '--review-library-resting-opacity': '.78',
      '--review-library-resting-saturation': '.85',
      transition: `--review-library-focus-reveal ${hoverFadeTiming}`,
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      '[data-court-art-hover] &': {
        '--review-library-focus-reveal': '100%',
        '--review-library-resting-opacity': '1',
        '--review-library-resting-saturation': '1',
      },
      '--court-edge-fade': `linear-gradient(to right, transparent, ${opaque} calc(8% + 100px))`,
      marginLeft: 'calc(25px + 4%)',
      '& > $panel': { left: '5%' },
    },
    revealed: {
      '--review-library-hover-highlight': '1',
    },
    crossfade: {
      position: 'absolute', left: 0, top: 0, width: '100%', pointerEvents: 'none', transition: crossfadeTransition,
      '&[aria-hidden="true"]': { opacity: 0 },
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    // The mount fade animates the children and the leave fade transitions the
    // parent: an animation on one element would override its own transition,
    // so leaving mid-entrance would hide the floors at once.
    lowerFloors: {
      transition: `opacity ${fadeTiming}`,
      '& > *': { animation: `$reviewLibraryFloorsAppear ${fadeTiming}` },
      '&[inert]': { opacity: 0 },
      '@media (prefers-reduced-motion: reduce)': { transition: 'none', '& > *': { animation: 'none' } },
    },
    '@keyframes reviewLibraryFloorsAppear': { from: { opacity: 0 } },
    painting: {
      zIndex: -2, maskImage: 'var(--review-library-bottom-fade)',
      '& picture, & img': { display: 'block', width: '100%' },
      '& img': { height: 'auto' },
    },
    restingArt: {
      opacity: 'var(--review-library-resting-opacity)',
      filter: 'saturate(var(--review-library-resting-saturation))',
      transition: `${crossfadeTransition}, filter ${hoverFadeTiming}`,
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    restingPainting: {
      maskImage: 'var(--review-library-resting-focus)',
      '& $strip': { maskImage: 'none' },
    },
    restingStairs: {
      maskComposite: 'intersect, add',
      maskSize: '100% 100%',
      maskRepeat: 'no-repeat',
      maskImage: [
        'var(--review-library-painting-image)',
        `linear-gradient(to bottom, ${opaque} 82%, transparent 94%)`,
        `linear-gradient(to right, transparent 17%, ${opaque} 23%)`,
      ].join(', '),
    },
    stairLayer: { zIndex: 2 },
    strip: { position: 'relative', height: '100%', maskImage: 'var(--court-edge-fade)' },
    panel: {
      '--review-library-bottom-fade': `linear-gradient(to bottom, ${opaque} calc(100% - 200px), transparent 100%)`,
      position: 'relative',
    },
    foundations: {
      top: 0, marginBottom: 0,
      '--court-edge-fade': foundationEdgeFade,
      '& > $panel': {
        isolation: 'isolate', left: 0,
        '--review-library-bottom-fade': `linear-gradient(to bottom, transparent, ${opaque} 12cqw, ${opaque} calc(100% - 16cqw), transparent)`,
      },
      '& $strip': {
        '& picture': {
          position: 'relative', left: `${100 - foundationPictureWidth}%`, width: `${foundationPictureWidth}%`,
          mixBlendMode: theme.dark ? 'normal' : 'multiply',
        },
        ...(!theme.dark && { backgroundColor: 'var(--page-background)' }),
      },
    },
    floorLayer: { zIndex: -1 },
    floorWash: {
      position: 'absolute', left: 0, right: 0, pointerEvents: 'none',
      backgroundColor: 'var(--page-background)',
      maskImage: `url("${cloudinaryArt}/${artFiles.floorWash}"), var(--court-edge-fade), var(--review-library-bottom-fade)`,
      maskSize: '100% var(--wash-atlas-height), 100% 100%, 100% var(--paint-height)',
      maskPosition: 'center var(--wash-atlas-position), center, center var(--paint-position)',
      maskRepeat: 'no-repeat', maskComposite: 'intersect',
      visibility: 'hidden', opacity: 0, transition: 'opacity 550ms ease-out, visibility 0s 550ms',
      '&::before': {
        content: '""', position: 'absolute', inset: 0, backgroundImage: 'var(--review-library-painting-image)',
        backgroundSize: '100% var(--paint-height)', backgroundPosition: 'center var(--paint-position)',
        filter: 'saturate(.5)', opacity: .75,
      },
      '@media (hover: hover)': {
        ...Object.fromEntries(paintedFloors.map(({year}) => [
          `$panel[data-court-hover-floor="${year}"] &[data-floor-wash="${highlightedWash(year)}"]`,
          activeFloorWash,
        ])),
      },
      ...Object.fromEntries(paintedFloors.map(({year}) => [
        `$panel:not([data-court-hover-floor]):has([data-court-floor="${year}"] :focus-visible) &[data-floor-wash="${highlightedWash(year)}"]`,
        activeFloorWash,
      ])),
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    foundationWash: {
      maskImage: 'var(--foundation-floor-wash), var(--court-edge-fade), var(--review-library-bottom-fade)',
      maskSize: '100% 100%, 100% 100%, 100% var(--paint-height)',
      maskPosition: 'center, center, center var(--paint-position)',
      '&::before': {
        backgroundSize: `${foundationPictureWidth}% var(--paint-height)`,
        backgroundPosition: 'right var(--paint-position)',
        mixBlendMode: theme.dark ? 'normal' : 'multiply',
      },
    },
    footer: {
      ...theme.typography.postStyle,
      position: 'relative', zIndex: 5, padding: '8px 5% 32px', textAlign: 'center',
      fontSize: 12, lineHeight: 1.5, fontStyle: 'italic',
      color: theme.palette.text.secondary,
      '& p': { margin: 0 },
      '& p + p': { marginTop: 2 },
      '& a': { color: theme.palette.link.color, textDecoration: 'none' },
    },
  };
});

function boundsStyle([x, y, w, h]: PaintedBounds, {width, height}: PaintedPanel): React.CSSProperties {
  return { left: `${100 * x / width}%`, top: `${100 * y / height}%`,
    width: `${100 * w / width}%`, height: `${100 * h / height}%` };
}

const edgeFractions = [0, 80, 160, 240, 320, 400, 480, 560, 640, 724].map(x => x / 724);

function edgeDepthAt(edge: number[], x: number) {
  const right = Math.max(1, edgeFractions.findIndex(fraction => fraction >= x));
  const left = right - 1;
  const along = (x - edgeFractions[left]) / (edgeFractions[right] - edgeFractions[left]);
  return edge[left] + ((edge[right] - edge[left]) * along);
}

function registerPanel(panel: PaintedPanel, imageSize: Pick<PaintedPanel, 'width' | 'height'> & {visibleWidth?: number} = panel) {
  const localAsset = panel.imagePath.startsWith('/');
  const avif = localAsset ? undefined : `${cloudinaryArt}/f_avif,q_68/${panel.imagePath}`;
  const webp = localAsset ? panel.imagePath : `${cloudinaryArt}/${panel.imagePath}`;
  const webpSource = `url("${webp}") type("image/webp")`;
  const paintingImage = avif ? `image-set(url("${avif}") type("image/avif"), ${webpSource})` : `url("${webp}")`;
  return {
    ...panel,
    imageSize,
    avif,
    webp,
    style: {
      aspectRatio: `${imageSize.visibleWidth ?? imageSize.width} / ${imageSize.height}`,
      '--review-library-painting-image': paintingImage,
    },
    regions: panel.floors.map(painting => {
      const floor = libraryFloors.find(floor => floor.year === painting.year);
      if (!floor) {
        throw new Error(`The library has no floor for ${painting.year}.`);
      }
      return {painting, floor};
    }),
  };
}

const fullCourts = registerPanel({
  ...watercolorCourtsPainting,
  imagePath: artFiles.tower,
  alt: 'Watercolor library courts, from the 2027 scaffolding past a mechanical fox and gilded carp in the 2023 garden to the 2018 map archive.',
});
const restingCourts = registerPanel({
  ...watercolorCourtsPainting,
  imagePath: artFiles.resting,
  height: 1780,
  floors: watercolorCourtsPainting.floors.filter(floor => floor.year >= 2023),
  alt: 'The watercolor library descends into the 2023 garden, where painted stonework fades into graphite.',
});
const foundations = registerPanel({
  ...watercolorCourtFoundations,
  imagePath: artFiles.foundations,
  alt: 'A weathered stone arcade fades into paper above the 2017 dungeon. Light spills around a closed door at the stair landing. Silver halls and golden galleries descend to the Stacks.',
}, {...foundationImageSize, visibleWidth: foundationImageSize.width * watercolorCourtFoundations.width / foundationSourceWidth});
const paintings = [restingCourts, fullCourts];
const foundationPainting = [foundations];
const panelsByName = {resting: restingCourts, courts: fullCourts, foundations};
type PanelName = keyof typeof panelsByName;

function isPanelName(name: string | undefined): name is PanelName {
  return name !== undefined && name in panelsByName;
}

function panelName(panel: typeof fullCourts): PanelName {
  if (panel === restingCourts) return 'resting';
  return panel === foundations ? 'foundations' : 'courts';
}

interface CourtLocation {
  panel: HTMLElement
  floor: PaintedFloor['year']
}

export function locateCourtFloor(rail: HTMLElement, clientX: number, clientY: number): CourtLocation | null {
  for (const panel of rail.querySelectorAll<HTMLElement>('[data-court-panel]')) {
    const {left, top, width, height} = panel.getBoundingClientRect();
    const x = (clientX - left) / width;
    const y = (clientY - top) / height;
    if (x < 0 || x >= 1 || y < 0 || y >= 1) continue;
    const name = panel.dataset.courtPanel;
    if (!isPanelName(name)) throw new Error(`The Review library has no panel called "${name}".`);
    const painted = panelsByName[name];
    const depth = y * painted.height;
    const floor = painted.floors.findLast(({upperEdge}) => edgeDepthAt(upperEdge, x) <= depth);
    if (floor) return {panel, floor: floor.year};
  }
  return null;
}

export function markHoveredCourtFloor(rail: HTMLElement, location: CourtLocation | null) {
  for (const panel of rail.querySelectorAll<HTMLElement>('[data-court-panel]')) {
    if (panel === location?.panel) {
      panel.setAttribute('data-court-hover-floor', String(location.floor));
    } else {
      panel.removeAttribute('data-court-hover-floor');
    }
  }
}

function washBand(floors: PaintedFloor[], index: number, height: number) {
  return {
    top: Math.min(...(floors[index - 1] ?? floors[index]).upperEdge),
    bottom: Math.max(...(floors[index + 2]?.upperEdge ?? [height])),
  };
}
const floorWashes = watercolorCourtsPainting.floors.map((floor, index, floors) => {
  const {height} = watercolorCourtsPainting;
  const {top, bottom} = washBand(floors, index, height);
  return {
    year: floor.year,
    style: {
      ...courtBandStyle(top, bottom, height),
      '--wash-atlas-height': `${100 * floors.length}%`, '--wash-atlas-position': `${100 * index / (floors.length - 1)}%`,
    },
  };
});

const foundationFloorWashes = watercolorCourtFoundations.floors.map((floor, index, floors) => {
  const {height} = watercolorCourtFoundations;
  const {top, bottom} = washBand(floors, index, height);
  const centerBoundary = (edge: number[]) => edge[Math.floor(edge.length / 2)];
  const fadeIn = Math.max(index === 0 ? 18 : 0, 100 * (centerBoundary(floor.upperEdge) - top) / (bottom - top));
  const fadeOut = floors[index + 1] ? 100 * (centerBoundary(floors[index + 1].upperEdge) - top) / (bottom - top) : 100;
  const wash = `linear-gradient(to bottom, transparent 0%, black ${fadeIn}%, black ${fadeOut}%, ${fadeOut === 100 ? 'black' : 'transparent'} 100%)`;
  return {
    year: floor.year,
    style: {...courtBandStyle(top, bottom, height), '--foundation-floor-wash': wash},
  };
});

function LibraryPanel({panel, participation}: {
  panel: typeof fullCourts
  participation: ReviewParticipation
}) {
  const classes = useStyles(styles);
  const revealed = panel === fullCourts;
  const inFoundations = panel === foundations;
  return <div className={classes.panel} style={panel.style} data-court-panel={panelName(panel)}>
    {(inFoundations ? foundationPainting : paintings).map(art => <div key={art.imagePath}
      className={classNames(classes.crossfade, classes.painting, art === restingCourts && classes.restingPainting)}
      style={art.style} aria-hidden={art !== panel || undefined} data-court-resting-painting={art === restingCourts || undefined}>
      <div className={classes.strip}>
        <picture>
          {art.avif && <source media={`(min-width: ${REVIEW_LIBRARY_MIN_WIDTH}px)`} type="image/avif" srcSet={art.avif} />}
          <source media={`(min-width: ${REVIEW_LIBRARY_MIN_WIDTH}px)`} srcSet={art.webp} />
          <img width={art.imageSize.width} height={art.imageSize.height} decoding="async" loading={inFoundations ? "lazy" : undefined}
            fetchPriority={art === fullCourts ? "low" : undefined}
            src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt={art.alt} />
        </picture>
      </div>
    </div>)}
    <div aria-hidden="true">
      <div className={classNames(classes.crossfade, classes.floorLayer)} style={(inFoundations ? foundations : fullCourts).style}
        aria-hidden={(!revealed && !inFoundations) || undefined}>
        {(inFoundations ? foundationFloorWashes : floorWashes).map(({year, style}) =>
          <div key={year} data-floor-wash={year} className={classNames(classes.floorWash, inFoundations && classes.foundationWash)} style={style} />)}
      </div>
      {(inFoundations ? foundationPainting : paintings).map(art =>
        <div key={art.imagePath} className={classNames(classes.crossfade, classes.stairLayer, art === restingCourts && [classes.restingArt, classes.restingStairs])}
          style={art.style} aria-hidden={art !== panel || undefined}>
          <CourtStairWashes panelHeight={art.height} resting={art === restingCourts} foundations={inFoundations} />
        </div>)}
    </div>
    {panel.regions.map(({painting, floor}) =>
      <section key={painting.year} data-court-floor={painting.year} aria-label={`The ${painting.year} library`}>
        {painting.inscription && painting.year !== 'basement' && (painting.year > CURRENT_YEAR
          ? <PaintedYearEntrance year={painting.year} style={boundsStyle(painting.inscription, panel)} />
          : <PaintedYearLink year={painting.year} style={boundsStyle(painting.inscription, panel)} />)}
        {floor.exhibits.flatMap(exhibit => exhibit.paintedAt.map(target =>
          <ReviewLibraryExhibitLink key={exhibit.href + target[0]} exhibit={exhibit}
            style={boundsStyle(target, panel)} horizontalPosition={target[0] / panel.width} />))}
        <WatercolorCourtEntrances year={painting.year} panelHeight={panel.height} participation={participation} foundations={inFoundations} />
      </section>)}
  </div>;
}

export default function ReviewLibraryPainting({revealed, retained, participation, showFoundations}: {
  revealed: boolean
  retained: boolean
  showFoundations: boolean
  participation: ReviewParticipation
}) {
  const classes = useStyles(styles);
  const style = {
    aspectRatio: fullCourts.style.aspectRatio,
    '--court-bottom-fade': revealed ? 'var(--review-library-bottom-fade)' : 'var(--review-library-resting-focus)',
  };
  const footerContents = <>
    <p>2018 was the first Review.</p>
    <p><Link to={reviewPostPath}>Learn</Link> about the Review, or <ReviewLibraryExplore floor={2018}>explore</ReviewLibraryExplore> the Library</p>
  </>;
  return <>
    <style>{`@property --review-library-focus-reveal {
      syntax: "<percentage>";
      inherits: true;
      initial-value: 0%;
    }`}</style>
    <div className={classNames(classes.library, revealed && classes.revealed)} style={style}>
      <LibraryPanel panel={revealed ? fullCourts : restingCourts} participation={participation} />
    </div>
    <footer className={classNames(classes.footer, classes.lowerFloors)} hidden={!retained} inert={!revealed}>
      {footerContents}
    </footer>
    {retained && showFoundations && <>
      <div className={classNames(classes.library, classes.revealed, classes.foundations, classes.lowerFloors)} inert={!revealed}>
        <LibraryPanel panel={foundations} participation={participation} />
      </div>
      <footer className={classNames(classes.footer, classes.lowerFloors)} inert={!revealed}>
        {footerContents}
      </footer>
    </>}
  </>;
}
