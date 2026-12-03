import React from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { Link } from '@/lib/reactRouterWrapper';
import { REVIEW_YEAR, reviewPostPath } from '@/lib/reviewUtils';
import { watercolorCourtFoundations } from './watercolorCourtFoundations';
import WatercolorCourtEntrances, { CourtStairWashes } from './WatercolorCourtEntrances';
import { courtBandStyle, watercolorCourtsPainting, type PaintedBounds, type PaintedFloor } from './watercolorCourtsPainting';
import { libraryFloors } from './reviewLibraryExhibits';
import { PaintedYearLink, ReviewLibraryExhibitLink } from './ReviewLibraryExhibitLink';
import { ReviewLibraryExplore, ReviewLibraryGameProvider } from './ReviewLibraryExplore';

interface PaintedPanel {
  imagePath: string
  tapered?: boolean
  width: number
  height: number
  alt: string
  floors: PaintedFloor[]
}

const edgeFade = 'linear-gradient(to right, transparent, black 8%)';
const foundationImageSize = {width: 1100, height: 3292, visibleWidth: 913};
const foundationPictureWidth = 100 * foundationImageSize.width / foundationImageSize.visibleWidth;
const activeFloorWash = {visibility: 'visible', opacity: 1, transitionDelay: '0s'};

const styles = defineStyles('ReviewLibraryPainting', theme => ({
  library: {
    position: 'relative', top: -50, marginBottom: -50, overflowX: 'clip',
    '--review-library-hover-highlight': '0',
    '& > $panel': { transform: 'translateX(25px)' },
  },
  revealed: {
    '--review-library-hover-highlight': '1',
  },
  crossfade: {
    position: 'absolute', left: 0, top: 0, width: '100%', pointerEvents: 'none', transition: 'opacity 1500ms ease-in-out',
    '&[aria-hidden="true"]': { opacity: 0 },
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  },
  painting: {
    zIndex: -2, maskImage: 'var(--review-library-bottom-fade)',
    '& picture, & img': { display: 'block', width: '100%' },
    '& img': { height: 'auto' },
  },
  taperedPainting: { maskImage: 'none' },
  strip: { position: 'relative', height: '100%', maskImage: edgeFade },
  panel: {
    '--review-library-bottom-fade': 'linear-gradient(to bottom, black calc(100% - 200px), transparent 100%)',
    position: 'relative',
  },
  foundations: {
    top: 0, marginBottom: 0,
    '& > $panel': {
      transform: 'none',
      '--review-library-bottom-fade': 'linear-gradient(to bottom, transparent, black 10cqw, black calc(100% - 16cqw), transparent)',
    },
    '& $strip': {
      maskImage: 'linear-gradient(to right, transparent, black 7%)',
      '& picture': {
        position: 'relative', left: `${100 - foundationPictureWidth}%`, width: `${foundationPictureWidth}%`,
        mixBlendMode: theme.dark ? 'normal' : 'multiply',
      },
      ...(!theme.dark && { backgroundColor: 'var(--page-background)' }),
    },
  },
  floorLayer: { zIndex: -1 },
  floorHit: { position: 'absolute', left: 0, right: 0 },
  floorWash: {
    position: 'absolute', left: 0, right: 0, pointerEvents: 'none',
    backgroundColor: 'var(--page-background)',
    maskImage: 'url("/annual-review/2025/watercolor-courts/floor-washes.webp"), var(--review-library-bottom-fade)',
    maskSize: '100% var(--wash-atlas-height), 100% var(--paint-height)',
    maskPosition: 'center var(--wash-atlas-position), center var(--paint-position)',
    maskRepeat: 'no-repeat', maskComposite: 'intersect',
    visibility: 'hidden', opacity: 0, transition: 'opacity 550ms ease-out, visibility 0s 550ms',
    '&::before': {
      content: '""', position: 'absolute', inset: 0, backgroundImage: 'var(--review-library-painting-image)',
      backgroundSize: '100% var(--paint-height)', backgroundPosition: 'center var(--paint-position)',
      filter: 'saturate(.5)', opacity: .75,
    },
    '@media (hover: hover)': {
      ...Object.fromEntries(watercolorCourtsPainting.floors.map(({year}) => [
        `$panel:has([data-court-floor="${year}"]:hover) &[data-floor-wash="${Math.min(year, REVIEW_YEAR)}"]`,
        activeFloorWash,
      ])),
      [`[data-court-entry-hover] $panel:not(:has([data-court-floor]:hover)) &[data-floor-wash="${REVIEW_YEAR}"]`]: activeFloorWash,
    },
    ...Object.fromEntries(watercolorCourtsPainting.floors.map(({year}) => [
      `$panel:not(:hover):not([data-court-entry-hover] *):has([data-court-floor="${year}"] :focus-visible) &[data-floor-wash="${year}"]`,
      activeFloorWash,
    ])),
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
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
}));

function boundsStyle([x, y, w, h]: PaintedBounds, {width, height}: PaintedPanel): React.CSSProperties {
  return { left: `${100 * x / width}%`, top: `${100 * y / height}%`,
    width: `${100 * w / width}%`, height: `${100 * h / height}%` };
}

const edgePercentages = [0, 80, 160, 240, 320, 400, 480, 560, 640, 724].map(x => 100 * x / 724);

function entranceStyle(upper: number[], lower: number[], height: number): React.CSSProperties {
  const top = Math.min(...upper);
  const span = Math.max(...lower) - top;
  function edgePoint(y: number, index: number) {
    return `${edgePercentages[index]}% ${100 * (y - top) / span}%`;
  }
  const perimeter = [...upper.map(edgePoint), ...lower.map(edgePoint).reverse()];
  return { top: `${100 * top / height}%`, height: `${100 * span / height}%`, clipPath: `polygon(${perimeter.join(', ')})` };
}

function registerPanel(panel: PaintedPanel, imageSize: Pick<PaintedPanel, 'width' | 'height'> & {visibleWidth?: number} = panel) {
  const avif = `${panel.imagePath}.avif`;
  const webp = `${panel.imagePath}.webp`;
  return {
    ...panel,
    imageSize,
    avif,
    webp,
    style: {
      aspectRatio: `${imageSize.visibleWidth ?? imageSize.width} / ${imageSize.height}`,
      '--review-library-painting-image': `image-set(url("${avif}") type("image/avif"), url("${webp}") type("image/webp"))`,
    },
    regions: panel.floors.map((painting, index) => {
      const floor = libraryFloors.find(floor => floor.year === painting.year);
      if (!floor || floor.exhibits.length !== painting.exhibits.length) {
        throw new Error(`The exhibits for ${painting.year} do not match the library painting.`);
      }
      const lowerEdge = panel.floors[index + 1]?.upperEdge ?? edgePercentages.map(() => panel.height);
      return {painting, floor, entrance: entranceStyle(painting.upperEdge, lowerEdge, panel.height)};
    }),
  };
}

const artPath = '/annual-review/2025/watercolor-courts';
const fullCourts = registerPanel({
  ...watercolorCourtsPainting,
  imagePath: artPath + '/tower',
  alt: 'Watercolor library courts, from the 2027 scaffolding past a mechanical fox and gilded carp in the 2023 garden to the 2018 map archive.',
});
const restingCourts = registerPanel({
  ...watercolorCourtsPainting,
  imagePath: artPath + '/garden-tracing',
  height: 2060,
  floors: watercolorCourtsPainting.floors.filter(floor => floor.year >= 2023),
  alt: 'The watercolor library descends into the 2023 garden, where the painted stonework and exhibits dissolve into graphite lines.',
  tapered: true,
});
const foundations = registerPanel({
  ...watercolorCourtFoundations,
  imagePath: artPath + '/foundations',
  alt: 'An underground library descends through grey dungeons, silver halls, and golden galleries to the Stacks. The balconies fade into pencil lines at the left.',
}, foundationImageSize);
const paintings = [restingCourts, fullCourts];
const foundationPainting = [foundations];
const rightMirror: PaintedBounds = [865, 1994, 52, 88];
const floorWashes = watercolorCourtsPainting.floors.map((floor, index, floors) => {
  const {height} = watercolorCourtsPainting;
  const top = Math.min(...(floors[index - 1]?.upperEdge ?? floor.upperEdge));
  const bottom = Math.max(...(floors[index + 2]?.upperEdge ?? [height]));
  return {
    year: floor.year,
    style: {
      ...courtBandStyle(top, bottom, height),
      '--wash-atlas-height': `${100 * floors.length}%`, '--wash-atlas-position': `${100 * index / (floors.length - 1)}%`,
    },
  };
});

function LibraryPanel({panel, nominationHref}: {
  panel: typeof fullCourts
  nominationHref: string
}) {
  const classes = useStyles(styles);
  const revealed = panel === fullCourts;
  const inFoundations = panel === foundations;
  return <div className={classes.panel} style={panel.style} data-court-panel>
    {(inFoundations ? foundationPainting : paintings).map(art => <div key={art.imagePath}
      className={classNames(classes.crossfade, classes.painting, art.tapered && classes.taperedPainting)}
      style={art.style} aria-hidden={art !== panel || undefined}>
      <div className={classes.strip}>
        <picture>
          <source media="(min-width: 1200px)" type="image/avif" srcSet={art.avif} />
          <source media="(min-width: 1200px)" srcSet={art.webp} />
          <img width={art.imageSize.width} height={art.imageSize.height} decoding="async" loading={inFoundations ? "lazy" : undefined}
            src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt={art.alt} />
        </picture>
      </div>
    </div>)}
    {!inFoundations && <div aria-hidden="true">
      <div className={classNames(classes.crossfade, classes.floorLayer)} style={fullCourts.style} aria-hidden={!revealed || undefined}>
        {floorWashes.map(({year, style}) =>
          <div key={year} data-floor-wash={year} className={classes.floorWash} style={style} />)}
      </div>
      {paintings.map(art =>
        <div key={art.imagePath} className={classes.crossfade} style={art.style} aria-hidden={art !== panel || undefined}>
          <CourtStairWashes panelHeight={art.height} resting={art === restingCourts} />
        </div>)}
    </div>}
    {panel.regions.map(({painting, floor, entrance}) =>
      <section key={painting.year} data-court-floor={painting.year} aria-label={`The ${painting.year} library`}>
        {revealed &&
          <div aria-hidden="true" className={classNames(classes.floorHit, classes.floorLayer)} style={entrance} />}
        {painting.inscription && painting.year !== 'basement' &&
          <PaintedYearLink year={painting.year} style={boundsStyle(painting.inscription, panel)} />}
        {floor.exhibits.map((exhibit, index) => {
          const bounds = painting.exhibits[index];
          const targets = revealed && painting.year === 2021 && exhibit.href === '/posts/SWxnP5LZeJzuT3ccd'
            ? [bounds, rightMirror] : [bounds];
          return targets.map(target => <ReviewLibraryExhibitLink key={exhibit.href + target[0]} exhibit={exhibit}
            style={boundsStyle(target, panel)} horizontalPosition={target[0] / panel.width} />);
        })}
        <WatercolorCourtEntrances year={painting.year} panelHeight={panel.height} nominationHref={nominationHref} />
      </section>)}
  </div>;
}

export default function ReviewLibraryPainting({revealed, nominationHref}: {
  revealed: boolean
  nominationHref: string
}) {
  const classes = useStyles(styles);
  const style = {
    aspectRatio: fullCourts.style.aspectRatio,
    '--court-edge-fade': edgeFade,
    '--court-bottom-fade': revealed ? 'var(--review-library-bottom-fade)' : 'linear-gradient(black, black)',
  };
  return <ReviewLibraryGameProvider>
    <div className={classNames(classes.library, revealed && classes.revealed)} style={style}>
      <LibraryPanel panel={revealed ? fullCourts : restingCourts} nominationHref={nominationHref} />
    </div>
    <footer id="review-library-footer" className={classes.footer} hidden={!revealed}>
      <p>2018 was the first Review.</p>
      <p><Link to={reviewPostPath}>Learn</Link> about the Review, or <ReviewLibraryExplore floor={2018}>explore</ReviewLibraryExplore> the Library</p>
    </footer>
    {revealed && <div className={classNames(classes.library, classes.revealed, classes.foundations)}>
      <LibraryPanel panel={foundations} nominationHref={nominationHref} />
    </div>}
  </ReviewLibraryGameProvider>;
}
