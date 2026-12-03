import React, { useState } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { Link } from '@/lib/reactRouterWrapper';
import { reviewPostPath } from '@/lib/reviewUtils';
import { workshopGalleriesPainting } from './workshopGalleriesPainting';
import { gardenGalleriesPainting } from './gardenGalleriesPainting';
import { hangingGalleriesPainting } from './hangingGalleriesPainting';
import WatercolorCourtEntrances, { CourtStairWashes } from './WatercolorCourtEntrances';
import { courtBandStyle, watercolorCourtsPainting } from './watercolorCourtsPainting';
import { archiveFloorPitch, archiveWatercolorPainting } from './archiveWatercolorPainting';
import { dungeonFoundationsPainting, readingRoomsPainting, upperGalleriesPainting } from './readingRoomsPainting';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import { libraryFloors } from './reviewLibraryExhibits';
import { exhibitShowsKarma, PaintedYearLink, ReviewLibraryExhibitLink } from './ReviewLibraryExhibitLink';
import { ReviewLibraryExplore, ReviewLibraryGameProvider } from './ReviewLibraryExplore';
import { leftEdgeFade, offsetTower, offsetTowerFoundations, type OffsetFloor, type PaintedBounds } from './offsetTowerPaintings';

interface PaintedPanel {
  imagePath: string
  backgroundMaskPath?: string
  tapered?: boolean
  width: number
  height: number
  alt: string
  floors: OffsetFloor[]
}

const archiveKarmaQuery = gql(`
  query OffsetReviewLibraryArchiveKarma($postIds: [String!]) {
    posts(selector: { default: { exactPostIds: $postIds } }, limit: 50) {
      results { _id baseScore }
    }
  }
`);

function postIdFromHref(href: string): string {
  const match = /^\/posts\/([^/?#]+)/.exec(href);
  if (!match) throw new Error(`The archive exhibit ${href} is not a LessWrong post.`);
  return match[1];
}

const archivePostIds = libraryFloors.flatMap(floor => floor.exhibits)
  .filter(exhibit => exhibitShowsKarma(exhibit.category))
  .map(exhibit => postIdFromHref(exhibit.href));

const styles = defineStyles('OffsetReviewLibrary', theme => ({
  painting: {
    position: 'absolute', inset: 0, pointerEvents: 'none', maskImage: 'var(--review-library-bottom-fade)',
    '& picture, & img': { display: 'block', width: '100%' },
    '& img': { height: 'auto' },
  },
  taperedPainting: { maskImage: 'none' },
  crossfadePainting: {
    bottom: 'auto', width: '100%', transition: 'opacity 1500ms ease-in-out',
    '&[aria-hidden="true"]': { opacity: 0 },
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  },
  courtBackdrop: { zIndex: -2 },
  courtOverlay: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' },
  strip: { position: 'relative', height: '100%', maskImage: leftEdgeFade },
  mutedBackground: {
    position: 'absolute', inset: 0, backgroundColor: 'var(--page-background)',
    maskSize: '100% 100%', maskRepeat: 'no-repeat',
    opacity: 0, transition: 'opacity 1s ease-in-out',
    '&::before': {
      content: '""', position: 'absolute', inset: 0, backgroundImage: 'var(--offset-panel-image)',
      backgroundSize: '100% 100%', filter: 'saturate(.5)', opacity: .75,
    },
    '@media (hover: hover)': { '$panel:hover &': { opacity: 1 } },
    '$panel:has(:focus-visible) &': { opacity: 1 },
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  },
  panel: {
    '--review-library-bottom-fade': 'linear-gradient(to bottom, black calc(100% - 200px), transparent 100%)',
    position: 'relative',
    '& a:hover, & a:focus-visible': { '--offset-exhibit-image': 'var(--offset-panel-image)' },
  },
  entrance: { position: 'absolute', left: 0, right: 0 },
  courtFloorLayer: { zIndex: -1 },
  courtFloorWash: {
    position: 'absolute', left: 0, right: 0, pointerEvents: 'none',
    backgroundColor: 'var(--page-background)',
    maskImage: 'url("/annual-review/2025/watercolor-courts/floor-washes.webp"), var(--review-library-bottom-fade)',
    maskSize: '100% var(--wash-atlas-height), 100% var(--paint-height)',
    maskPosition: 'center var(--wash-atlas-position), center var(--paint-position)',
    maskRepeat: 'no-repeat', maskComposite: 'intersect',
    visibility: 'hidden', opacity: 0, transition: 'opacity 220ms ease-out, visibility 0s 220ms',
    '&::before': {
      content: '""', position: 'absolute', inset: 0, backgroundImage: 'var(--offset-panel-image)',
      backgroundSize: '100% var(--paint-height)', backgroundPosition: 'center var(--paint-position)',
      filter: 'saturate(.5)', opacity: .75,
    },
    '@media (hover: hover)': {
      ...Object.fromEntries(watercolorCourtsPainting.floors.map(({year}) => [
        `$panel:has([data-court-floor="${year}"]:hover) &[data-floor-wash="${year}"]`,
        { visibility: 'visible', opacity: 1, transitionDelay: '0s' },
      ])),
    },
    ...Object.fromEntries(watercolorCourtsPainting.floors.map(({year}) => [
      `$panel:not(:hover):has([data-court-floor="${year}"] :focus-visible) &[data-floor-wash="${year}"]`,
      { visibility: 'visible', opacity: 1, transitionDelay: '0s' },
    ])),
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  },
  offsetPainting: {
    overflowX: 'clip', '--review-library-left-fade-offset': '-50px',
    '& > $panel': { transform: 'translateX(var(--review-library-offset-x, 75px))' },
  },
  shortPainting: {
    position: 'relative', top: -50, marginBottom: -50,
    '--review-library-offset-x': '25px', '--review-library-hover-highlight': '0',
  },
  stoneBalconies: {
    '--stone-painting-width': 'clamp(100cqw, 72svh, 116cqw)',
    top: 0, marginBottom: 0,
    paddingTop: 'max(56px, calc(100svh - 1.23 * var(--stone-painting-width)))',
    '& > $panel': {
      width: 'var(--stone-painting-width)', left: '50%', transform: 'translateX(-50%)',
    },
  },
  gardenCrop: {
    '& > $panel': {
      '--review-library-bottom-fade': 'none',
      clipPath: 'polygon(0 0, 100% 0, 100% 76%, 90% 85%, 86% 93%, 72% 94%, 44% 95%, 36% 100%, 32% 100%, 30% 93%, 24% 93%, 15% 87%, 0 75%)',
    },
    '& $mutedBackground': { maskSize: '100% auto', maskPosition: 'top' },
  },
  courtsPainting: {
    '--review-library-hover-highlight': '1',
  },
  foundationsReveal: {
    position: 'relative', zIndex: 5, opacity: 0, transition: 'opacity 700ms ease-out',
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  },
  foundationsReady: { opacity: 1 },
  watercolorArchive: {
    overflowX: 'clip',
    '& > $panel': {
      left: '50%', transform: 'translateX(-50%)',
      width: `${100 * archiveWatercolorPainting.width / (3 * archiveFloorPitch)}svh`, maxWidth: '145cqw',
      height: `${100 * archiveWatercolorPainting.height / (3 * archiveFloorPitch)}svh`,
    },
    '& $painting picture, & $painting img': { height: '100%' },
  },
  footer: {
    ...theme.typography.postStyle,
    position: 'relative', zIndex: 5, padding: '8px 5% 32px', textAlign: 'center',
    fontSize: 'clamp(14px, 3.1cqw, 16px)', lineHeight: 1.5, fontStyle: 'italic',
    color: theme.palette.text.secondary,
    '& p': { margin: 0 },
    '& p + p': { marginTop: 8 },
    '& button': { border: 0, padding: 0, background: 'none', font: 'inherit', cursor: 'pointer' },
    '& a, & button': { color: 'inherit', textDecoration: 'underline', textUnderlineOffset: '0.15em' },
    '& a:hover, & button:hover, & a:focus-visible, & button:focus-visible': { color: theme.palette.text.primary },
  },
  compactFooter: {
    fontSize: 12,
    '& p + p': { marginTop: 2 },
    '& a, & a:hover, & a:focus-visible': { color: theme.palette.link.color, textDecoration: 'none' },
  },
}), { allowNonThemeColors: true });

function boundsStyle([x, y, w, h]: PaintedBounds, {width, height}: PaintedPanel): React.CSSProperties {
  return { left: `${100 * x / width}%`, top: `${100 * y / height}%`,
    width: `${100 * w / width}%`, height: `${100 * h / height}%` };
}

const revealMargin = .3;

function revealedPaintingStyle([x, y, w, h]: PaintedBounds, {width, height}: PaintedPanel): React.CSSProperties {
  const revealWidth = w * (1 + (2 * revealMargin));
  const revealHeight = h * (1 + (2 * revealMargin));
  return {
    left: `${-100 * (x - (revealWidth / 2)) / revealWidth}%`, top: `${-100 * (y - (revealHeight / 2)) / revealHeight}%`,
    width: `${100 * width / revealWidth}%`, height: `${100 * height / revealHeight}%`,
    backgroundImage: 'var(--offset-exhibit-image, none)',
  };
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

function silverPierMask({width, height, floors}: PaintedPanel): string | undefined {
  const inscriptions = floors.flatMap(({year, inscription}) =>
    typeof year === 'number' && year >= 2011 && year <= 2014 && inscription ? [inscription] : []);
  if (!inscriptions.length) return;
  const x = inscriptions.reduce((sum, [cx]) => sum + cx, 0) / inscriptions.length;
  const top = Math.min(...inscriptions.map(([, cy, , h]) => cy - (h / 2)));
  const bottom = Math.max(...inscriptions.map(([, cy, , h]) => cy + (h / 2)));
  const centerX = 100 * x / width;
  const centerY = 50 * (top + bottom) / height;
  const radiusY = 70 * (bottom - top) / height;
  const pier = `radial-gradient(ellipse ${centerX}% ${radiusY}% at ${centerX}% ${centerY}%, rgba(0,0,0,.52) 58%, rgba(0,0,0,.42) 76%, transparent)`;
  return `${pier}, ${leftEdgeFade}`;
}

function registerPanel(panel: PaintedPanel, maskImage = silverPierMask(panel)) {
  const avif = `${panel.imagePath}.avif`;
  const webp = `${panel.imagePath}.webp`;
  return {
    ...panel,
    avif,
    webp,
    maskImage,
    style: {
      aspectRatio: `${panel.width} / ${panel.height}`,
      '--offset-panel-image': `image-set(url("${avif}") type("image/avif"), url("${webp}") type("image/webp"))`,
    },
    regions: panel.floors.map((painting, index) => {
      const floor = libraryFloors.find(floor => floor.year === painting.year);
      if (!floor || floor.exhibits.length !== painting.exhibits.length) {
        throw new Error(`The exhibits for ${painting.year} do not match the offset tower painting.`);
      }
      const lowerEdge = panel.floors[index + 1]?.upperEdge ?? edgePercentages.map(() => panel.height);
      return {painting, floor, entrance: entranceStyle(painting.upperEdge, lowerEdge, panel.height)};
    }),
  };
}

const tower = registerPanel({
  imagePath: '/annual-review/2025/arcade/tower', ...offsetTower,
  alt: 'A watercolor library tower. Follow the winding stair from the scaffolding of 2027 down through the galleries to 2018.',
});
const readingRooms = registerPanel({
  imagePath: '/annual-review/2025/reading-rooms/tower', ...readingRoomsPainting,
  alt: 'Sunlit library terraces descend from the 2027 scaffolding past a reading hall, a courtyard tree, and a gallery of mechanical animals to the 2018 stacks.',
});
const upperGalleries = registerPanel({
  imagePath: '/annual-review/2025/reading-rooms/upper-galleries', ...upperGalleriesPainting,
  backgroundMaskPath: '/annual-review/2025/reading-rooms/upper-galleries-background.svg',
  alt: 'A watercolor library, from scaffolding and sunlit reading rooms down to a courtyard above the sketched 2023 gallery.',
});
const galleryArtPath = '/annual-review/2025/garden-galleries/tower';
const galleryPanel = {
  ...gardenGalleriesPainting,
  alt: 'An illustrated history of LessWrong. Descend from the 2027 scaffolding through a hanging garden, a sandstone scriptorium and a blue-tiled library to the 2018 vault. Each sculpture opens a post.',
};
const courtsArtPath = '/annual-review/2025/watercolor-courts';
const courtsPanel = {
  ...watercolorCourtsPainting,
  alt: 'Watercolor library courts, from the 2027 scaffolding past a mechanical fox and gilded carp in the 2023 garden to the 2018 map archive.',
};
const courtsEdgeFade = 'linear-gradient(to right, transparent, black 8%)';
const galleryPaintings = {
  4: upperGalleries,
  5: registerPanel({...galleryPanel, imagePath: galleryArtPath}),
  6: registerPanel({...galleryPanel, imagePath: galleryArtPath + '-subdued'}),
  7: registerPanel({...courtsPanel, imagePath: courtsArtPath + '/tower'}, courtsEdgeFade),
  8: registerPanel({...courtsPanel, imagePath: courtsArtPath + '/tower-subdued'}, courtsEdgeFade),
  11: registerPanel({
    imagePath: courtsArtPath + '/garden-crop', backgroundMaskPath: courtsArtPath + '/background.svg',
    width: watercolorCourtsPainting.width, height: 1740,
    floors: watercolorCourtsPainting.floors.filter(floor => floor.year >= 2023),
    alt: 'The library descends from the 2027 scaffolding to a 2023 garden. A brass fox and golden carp emerge from the fading watercolor.',
  }),
  9: registerPanel({
    imagePath: '/annual-review/2025/stone-balconies/tower',
    backgroundMaskPath: '/annual-review/2025/stone-balconies/background.svg',
    alt: 'Scaffolding rises above a stone library. Arched reading rooms and curving balconies descend to a fern-lined waterfall.',
    width: 928,
    height: 1232,
    floors: [
      {year: 2027, upperEdge: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], inscription: [440, 307, 150, 55], exhibits: []},
      {year: 2026, upperEdge: [380, 324, 325, 328, 330, 335, 348, 369, 408, 416], inscription: [439, 570, 146, 53], exhibits: []},
      {year: 2025, upperEdge: [580, 536, 560, 575, 587, 579, 558, 475, 438, 434], inscription: [437, 816, 143, 49], exhibits: []},
      {year: 2024, upperEdge: [801, 762, 789, 817, 833, 825, 793, 720, 697, 720], inscription: [436, 1008, 142, 47],
        exhibits: [null, null, null, null, null, null, null]},
      {year: 2023, upperEdge: [1005, 945, 954, 991, 1019, 1011, 976, 891, 896, 927], inscription: [435, 1168, 136, 46],
        exhibits: [null, null, null, null, null, null, null]},
    ],
  }),
  10: registerPanel({
    ...workshopGalleriesPainting,
    imagePath: '/annual-review/2025/stone-balconies/workshop',
    backgroundMaskPath: '/annual-review/2025/stone-balconies/workshop-background.svg',
    alt: 'Carpenters fit bare shelves on the 2026 balcony. Visitors browse the stocked shelves of 2025, above two galleries of sculptures including a chained book, a clockwork fox and a golden carp.',
  }),
};

function isGalleryVariant(variant: number): variant is keyof typeof galleryPaintings {
  return variant in galleryPaintings;
}

const restingCourts = registerPanel({
  ...courtsPanel,
  imagePath: courtsArtPath + '/garden-tracing',
  height: 2060,
  floors: watercolorCourtsPainting.floors.filter(floor => floor.year >= 2023),
  alt: 'The watercolor library descends into the 2023 garden, where the painted stonework and exhibits dissolve into graphite lines.',
  tapered: true,
}, courtsEdgeFade);
const rightMirror: PaintedBounds = [865, 1994, 52, 88];
const courtsPaintings = [restingCourts, galleryPaintings[7]];
const courtWashFeather = 64;
const courtFloorWashes = watercolorCourtsPainting.floors.map((floor, index, floors) => {
  const {height} = watercolorCourtsPainting;
  const lowerEdge = floors[index + 1]?.upperEdge ?? [height];
  const top = Math.max(0, Math.min(...floor.upperEdge) - courtWashFeather);
  const bottom = Math.min(height, Math.max(...lowerEdge) + courtWashFeather);
  return {
    year: floor.year,
    style: {
      ...courtBandStyle(top, bottom, height),
      '--wash-atlas-height': `${100 * floors.length}%`, '--wash-atlas-position': `${100 * index / (floors.length - 1)}%`,
    },
  };
});
const hangingGalleries = registerPanel({
  imagePath: '/annual-review/2025/hanging-galleries/tower', ...hangingGalleriesPainting,
  alt: 'Below the reading terrace, a hanging garden gives way to Delft-tiled vaults, an alabaster hall, a brick bindery, a timber library and the basalt map room of 2018.',
}, 'linear-gradient(to right, transparent, black 8%)');
const hangingGallerySculptures = registerPanel({
  ...hangingGalleriesPainting, imagePath: '/annual-review/2025/hanging-galleries/sculptures', alt: hangingGalleries.alt,
}, hangingGalleries.maskImage);
const foundations = registerPanel({
  imagePath: '/annual-review/2025/arcade/foundations', ...offsetTowerFoundations,
  alt: 'The stair continues through the early LessWrong archive, from 2017 to 2006. Beneath it are works that influenced Eliezer Yudkowsky.',
});

const dungeonFoundations = registerPanel({
  imagePath: '/annual-review/2025/reading-rooms/dungeon-foundations', ...dungeonFoundationsPainting,
  alt: 'A rusty-red rock vault marked 2017 opens out of the sketched stone. Follow the stairs into the blue-gray 2016 gallery and down to the library foundations.',
});

const archiveMargin = 'max(0px, calc((100% - 100cqw) / 2))';
const watercolorArchive = registerPanel({
  imagePath: '/annual-review/2025/reading-rooms/archive-watercolor', ...archiveWatercolorPainting,
  alt: 'An illustrated descent through the early LessWrong library, from a red sandstone dungeon in 2017 to the books and instruments in the founders’ study.',
}, `linear-gradient(to right, transparent ${archiveMargin}, black calc(${archiveMargin} + 4%), black calc(96% - ${archiveMargin}), transparent calc(100% - ${archiveMargin}))`);

function LibraryPanel({panel, paintings, renderEntrance, loading = 'eager', archiveKarma, onImageSettled}: {
  panel: typeof tower
  paintings?: typeof tower[]
  renderEntrance?: (year: OffsetFloor['year']) => React.ReactNode
  loading?: 'lazy' | 'eager'
  archiveKarma?: ReadonlyMap<string, number>
  onImageSettled?: () => void
}) {
  const classes = useStyles(styles);
  return <div className={classes.panel} style={panel.style} data-court-panel={paintings ? true : undefined}>
    {(paintings ?? [panel]).map(art => <div key={art.imagePath}
      className={classNames(classes.painting, paintings && [classes.crossfadePainting, classes.courtBackdrop], art.tapered && classes.taperedPainting)}
      style={paintings ? art.style : undefined} aria-hidden={art !== panel || undefined}>
      <div className={classes.strip} style={{maskImage: art.maskImage}}>
        <picture>
          <source media="(min-width: 1200px)" type="image/avif" srcSet={art.avif} />
          <source media="(min-width: 1200px)" srcSet={art.webp} />
          <img width={art.width} height={art.height} decoding="async" loading={loading} onLoad={onImageSettled} onError={onImageSettled}
            src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt={art.alt} />
        </picture>
        {art.backgroundMaskPath && <div aria-hidden="true" className={classes.mutedBackground}
          style={{maskImage: `url("${art.backgroundMaskPath}")`}} />}
      </div>
    </div>)}
    {paintings && <div aria-hidden="true">
      <div className={classNames(classes.courtOverlay, classes.crossfadePainting, classes.courtFloorLayer)}
        style={galleryPaintings[7].style} aria-hidden={panel !== galleryPaintings[7] || undefined}>
        {courtFloorWashes.map(({year, style}) =>
          <div key={year} data-floor-wash={year} className={classes.courtFloorWash} style={style} />)}
      </div>
      {paintings.map(art =>
        <div key={art.imagePath} className={classNames(classes.courtOverlay, classes.crossfadePainting)}
          style={art.style} aria-hidden={art !== panel || undefined}>
          <CourtStairWashes panelHeight={art.height} resting={art === restingCourts} />
        </div>)}
    </div>}
    {panel.regions.map(({painting, floor, entrance}) =>
      <section key={painting.year} data-court-floor={paintings ? painting.year : undefined} aria-label={painting.year === 'basement' ? 'Eliezer Yudkowsky’s early influences' : `The ${painting.year} library`}>
        {panel === galleryPaintings[7] &&
          <div aria-hidden="true" className={classNames(classes.entrance, classes.courtFloorLayer)} style={entrance} />}
        {typeof painting.year === 'number' && painting.inscription &&
          <PaintedYearLink year={painting.year} style={boundsStyle(painting.inscription, panel)} />}
        {floor.exhibits.map((exhibit, index) => {
          const bounds = painting.exhibits[index];
          if (!bounds) return null;
          const targets = panel === galleryPaintings[7] && painting.year === 2021 && exhibit.href === '/posts/SWxnP5LZeJzuT3ccd'
            ? [bounds, rightMirror] : [bounds];
          return targets.map(target => <ReviewLibraryExhibitLink key={exhibit.href + target[0]} exhibit={exhibit}
            style={boundsStyle(target, panel)} horizontalPosition={target[0] / panel.width}
            revealedPainting={paintings ? undefined : revealedPaintingStyle(target, panel)}
            karma={exhibitShowsKarma(exhibit.category) ? archiveKarma?.get(postIdFromHref(exhibit.href)) : undefined} />);
        })}
        {renderEntrance ? renderEntrance(painting.year) :
          <div className={classes.entrance} style={entrance}><ReviewLibraryExplore floor={painting.year} /></div>}
      </section>)}
  </div>;
}

export default function OffsetReviewLibrary({variant, courtsRevealed, sculpturePalette, nominationHref, onNominate}: {
  variant: 1 | 2 | 3 | 18 | keyof typeof galleryPaintings
  courtsRevealed: boolean
  sculpturePalette: boolean
  nominationHref: string
  onNominate: React.MouseEventHandler<HTMLAnchorElement>
}) {
  const classes = useStyles(styles);
  const [expanded, setExpanded] = useState(false);
  const [foundationsReady, setFoundationsReady] = useState(false);
  const { data } = useQuery(archiveKarmaQuery, {
    variables: { postIds: archivePostIds }, ssr: false, skip: variant >= 4 || (variant !== 1 && !expanded),
  });
  const archiveKarma = new Map((data?.posts?.results ?? []).map(post => [post._id, post.baseScore]));

  function toggleFoundations(event: React.MouseEvent<HTMLButtonElement>) {
    if (!expanded) {
      setFoundationsReady(false);
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      event.currentTarget.scrollIntoView({block: 'start', behavior: reducedMotion ? 'instant' : 'smooth'});
    }
    setExpanded(!expanded);
  }

  const courtPanel = courtsRevealed ? galleryPaintings[7] : restingCourts;
  function renderCourtEntrance(year: OffsetFloor['year']) {
    return <WatercolorCourtEntrances year={year} panelHeight={courtPanel.height} nominationHref={nominationHref} />;
  }
  const courtStyle = {
    aspectRatio: galleryPaintings[7].style.aspectRatio,
    '--court-edge-fade': courtsEdgeFade,
    '--court-bottom-fade': courtsRevealed ? 'var(--review-library-bottom-fade)' : 'linear-gradient(black, black)',
  };

  if (isGalleryVariant(variant)) return <ReviewLibraryGameProvider>
    <div className={classNames(classes.offsetPainting, classes.shortPainting, variant === 11 && classes.gardenCrop, (variant === 9 || variant === 10) && classes.stoneBalconies,
      (variant === 8 || variant === 10 || courtsRevealed) && classes.courtsPainting)}
      style={variant === 7 ? courtStyle : undefined}>
      <LibraryPanel panel={variant === 7 ? courtPanel : galleryPaintings[variant]}
        paintings={variant === 7 ? courtsPaintings : undefined} renderEntrance={variant === 7 ? renderCourtEntrance : undefined} />
    </div>
    {variant === 11 && <footer className={classNames(classes.footer, classes.compactFooter)}>
      <p><Link to={reviewPostPath}>Learn</Link> about the Review, or <ReviewLibraryExplore floor={2023}>explore</ReviewLibraryExplore> the Library</p>
    </footer>}
    {variant === 7 && <footer id="review-library-footer" className={classNames(classes.footer, classes.compactFooter)} hidden={!courtsRevealed}>
      <p>2018 was the first Review.</p>
      <p><Link to={nominationHref}>Nominate posts?</Link> Or, <ReviewLibraryExplore floor={2018}>explore the library</ReviewLibraryExplore></p>
    </footer>}
  </ReviewLibraryGameProvider>;

  if (variant === 18) return <ReviewLibraryGameProvider>
    <div className={classNames(classes.offsetPainting, classes.shortPainting)}><LibraryPanel panel={sculpturePalette ? hangingGallerySculptures : hangingGalleries} /></div>
  </ReviewLibraryGameProvider>;

  if (variant === 1) return <ReviewLibraryGameProvider>
    <LibraryPanel panel={tower} />
    <LibraryPanel panel={foundations} loading="lazy" archiveKarma={archiveKarma} />
  </ReviewLibraryGameProvider>;

  return <ReviewLibraryGameProvider>
    <div className={classes.offsetPainting}><LibraryPanel panel={readingRooms} /></div>
    <div id="review-library-footer" className={classes.footer}>
      <p>The first LessWrong Review reviewed posts from 2018.</p>
      <p><Link to={reviewPostPath}>Learn more about the Review</Link>, or <button type="button"
        aria-expanded={expanded} aria-controls="review-library-foundations" onClick={toggleFoundations}
      >{expanded ? 'hide the earlier floors' : 'explore even deeper'}</button>.</p>
    </div>
    <div id="review-library-foundations">
      {expanded && <>
        <div className={classNames(classes.foundationsReveal, foundationsReady && classes.foundationsReady, variant === 3 && classes.watercolorArchive)}>
          <LibraryPanel panel={variant === 3 ? watercolorArchive : dungeonFoundations}
            archiveKarma={archiveKarma} onImageSettled={() => setFoundationsReady(true)} />
        </div>
        <footer className={classes.footer}>
          <p>You&apos;ve reached the founding of LessWrong!</p>
          <p>Go <Link to={nominationHref} onClick={onNominate}>nominate some posts</Link>, or, <ReviewLibraryExplore floor="basement">explore the bowels of the library</ReviewLibraryExplore>.</p>
        </footer>
      </>}
    </div>
  </ReviewLibraryGameProvider>;
}
