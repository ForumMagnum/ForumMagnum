import React from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { publishedReviewYears } from '@/lib/reviewUtils';
import { reviewWinnerSectionsInfo } from '@/lib/reviewWinnerSections';
import { libraryFloors, muralWidth, muralHeights, muralPoint, perspectiveInscriptions, perspectiveCrownFloorHeight, perspectiveGalleryFloorHeight, type LibraryExhibit, type LibraryView, type ReviewLibraryStorey } from './reviewLibraryArt';
import { ReviewLibraryExplore } from './ReviewLibraryExplore';

const styles = defineStyles('ReviewLibraryFloor', () => ({
  floor: {
    position: 'absolute', left: 0, right: 0,
    '&:hover, &:focus-within': { zIndex: 2 },
  },
  hotspot: {
    position: 'absolute', zIndex: 1, transform: 'translate(-50%, -50%)',
    display: 'block', borderRadius: '35%', textDecoration: 'none',
    '&:hover, &:focus-visible': { zIndex: 3, opacity: 1, outline: 'none' },
    '&:focus-visible': { outline: '2px solid #fff4bb', boxShadow: '0 0 0 3px #5b4733' },
  },
  year: {
    zIndex: 2,
    '&:hover': { background: 'rgba(255,225,158,.15)', boxShadow: '0 0 12px 3px rgba(255,226,152,.35)' },
  },
  object: {
    '&::before': {
      content: '""', position: 'absolute', inset: '-14%', pointerEvents: 'none',
      background: 'radial-gradient(ellipse, rgba(253,222,141,.5), rgba(255,227,143,.23) 45%, transparent 74%)',
      opacity: 0, transition: 'opacity 60ms',
    },
    '&:hover::before, &:focus-visible::before': { opacity: 1 },
    '&:hover $caption, &:focus-visible $caption': { opacity: 1, visibility: 'visible', transition: 'none' },
    '&:hover $reveal, &:focus-visible $reveal': { opacity: 1 },
    '@media (prefers-reduced-motion: reduce)': { '&::before, & $caption': { transition: 'none' } },
  },
  caption: {
    position: 'absolute', bottom: 'calc(100% + 6px)', left: '50%', transform: 'translateX(-50%)',
    display: 'flex', flexDirection: 'column', gap: 4,
    width: 'max-content', maxWidth: 'min(240px, 66cqw)', padding: '10px 14px 11px',
    color: ink, background: '#fff', border: '1px solid rgba(60,45,30,.1)', borderRadius: 2,
    boxShadow: '0 1px 2px rgba(40,30,20,.1), 0 8px 22px rgba(40,30,20,.16)',
    font: `normal 15px/1.28 ${serif}`, textAlign: 'left', pointerEvents: 'none',
    opacity: 0, visibility: 'hidden', transition: 'opacity 80ms, visibility 80ms',
  },
  reveal: {
    position: 'absolute', inset: '-30%', zIndex: -1, overflow: 'hidden', pointerEvents: 'none',
    maskImage: 'radial-gradient(closest-side, #000 58%, transparent)',
    opacity: 0, transition: 'opacity 60ms',
  },
  revealedPainting: { position: 'absolute', backgroundSize: '100% 100%' },
  alignLeft: { left: 0, transform: 'none' },
  alignRight: { left: 'auto', right: 0, transform: 'none' },
  kicker: {
    font: `600 9.5px/1.2 ${gillSans}`, letterSpacing: '.14em', textTransform: 'uppercase', color: '#8a7759',
  },
  title: { textWrap: 'balance' },
  byline: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 14,
    font: `400 12.5px/1.3 ${gillSans}`, color: 'rgba(43,37,32,.66)',
  },
  laureate: {
    padding: '13px 17px 13px', maxWidth: 'min(260px, 70cqw)', gap: 6,
    background: 'linear-gradient(#fffdf8, #fbf5e6)', border: '1px solid #c8a96a',
    boxShadow: 'inset 0 0 0 3px #fffdf8, inset 0 0 0 4px rgba(176,140,70,.4), 0 1px 2px rgba(60,40,10,.12), 0 12px 28px rgba(60,40,10,.22)',
    '& $title': { fontSize: 17, lineHeight: 1.22 },
    '& $kicker': { color: '#8a6a2c', '&::before': { content: '"◆"', marginRight: 6, fontSize: 7, verticalAlign: '.18em' } },
  },
  sequences: {
    padding: '13px 17px 13px', maxWidth: 'min(260px, 70cqw)', gap: 6,
    background: 'linear-gradient(#fcfdfe, #f1f4f8)', border: '1px solid #93a6bb',
    boxShadow: 'inset 0 0 0 3px #fcfdfe, inset 0 0 0 4px rgba(70,95,125,.35), 0 1px 2px rgba(20,35,55,.12), 0 12px 28px rgba(20,35,55,.2)',
    '& $title': { fontSize: 17, lineHeight: 1.22 },
    '& $kicker': { color: '#3e5671', '&::before': { content: '"◆"', marginRight: 6, fontSize: 7, verticalAlign: '.18em' } },
  },
  modest: {
    padding: '6px 10px 7px', maxWidth: 'min(210px, 60cqw)', gap: 2,
    background: '#fffdf9', border: '1px solid rgba(60,45,30,.12)', boxShadow: '0 1px 4px rgba(40,30,20,.12)',
    '& $title': { fontSize: 13.5 },
    '& $byline': { fontSize: 11.5 },
  },
}), { allowNonThemeColors: true });

export function yearDestination(year: number) {
  if (publishedReviewYears.has(year)) {
    return { href: `/bestoflesswrong?year=${year}&category=all#year-category-section`, label: `Best of LessWrong ${year}` };
  }
  const params = new URLSearchParams({
    after: `${year}-01-01`, before: `${year + 1}-01-01`, timeframe: 'allTime', filter: 'all', sortedBy: 'topAdjusted', limit: '50',
  });
  return { href: '/allPosts?' + params.toString(), label: `Top 50 posts of ${year} by adjusted karma` };
}

const ink = '#2b2520';
const serif = 'ETBookRoman, warnock-pro, Palatino, "Palatino Linotype", Georgia, serif';
const gillSans = 'gill-sans-nova, "Gill Sans", "Gill Sans MT", sans-serif';

type CardTier = 'laureate' | 'sequences' | 'modest' | 'plain';

function cardTier(category: LibraryExhibit['category']): CardTier {
  switch (category) {
    case 'sequences': return 'sequences';
    case 'archive': return 'modest';
    case 'companion':
    case 'foundation': return 'plain';
    default: return 'laureate';
  }
}

export function exhibitShowsKarma(category: LibraryExhibit['category']) {
  return category === 'archive';
}

function categoryLabel(category: LibraryExhibit['category']): string | undefined {
  switch (category) {
    case 'companion': return undefined;
    case 'sequences': return 'The Sequences';
    case 'archive': return 'Before the Annual Review';
    case 'foundation': return 'Early influence';
    default: return reviewWinnerSectionsInfo[category].title;
  }
}

interface PaintedTarget {
  point: [number, number]
  width: number
  height: number
}

interface FloorRegion {
  floor: ReviewLibraryStorey
  top: number
  bottom: number
  yearTarget: PaintedTarget | null
  objects: PaintedTarget[]
  targets: PaintedTarget[]
}

function exhibitTarget(exhibit: LibraryExhibit, view: LibraryView): PaintedTarget {
  const sparse = exhibit.category === 'archive' || exhibit.category === 'sequences' || exhibit.category === 'foundation';
  return { point: muralPoint(exhibit.position, view), width: sparse ? 142 : 86, height: sparse ? 94 : 62 };
}

function floorRegions(view: LibraryView): FloorRegion[] {
  const groups = libraryFloors.map(floor => {
    const objects = floor.exhibits.map(exhibit => exhibitTarget(exhibit, view));
    const crownInscription = view === 'perspective' ? perspectiveInscriptions.get(floor.year) : undefined;
    const inscription = floor.inscription && (crownInscription ?? muralPoint(floor.inscription, view));
    const yearTarget = inscription && { point: inscription, width: floor.year === 2025 ? 158 : 96, height: 39 };
    const targets = yearTarget ? [yearTarget, ...objects] : objects;
    return {floor, objects, yearTarget, targets};
  });
  const ends = groups.map(({targets}, i) => {
    if (view === 'perspective') {
      const crownFloors = Math.min(i + 1, 3);
      const galleryFloors = Math.max(i - 2, 0);
      return (crownFloors * perspectiveCrownFloorHeight) + (galleryFloors * perspectiveGalleryFloorHeight);
    }
    const next = groups[i + 1];
    if (!next) return muralHeights[view];
    return (Math.max(...targets.map(t => t.point[1])) + Math.min(...next.targets.map(t => t.point[1]))) / 2;
  });
  return groups.map((group, i) => ({ ...group, top: ends[i - 1] ?? 0, bottom: ends[i] }));
}

const regions = {
  birdseye: floorRegions('birdseye'),
  perspective: floorRegions('perspective'),
  isometric: floorRegions('isometric'),
  elevation: floorRegions('elevation'),
};

function targetStyle(target: PaintedTarget, region: FloorRegion): React.CSSProperties {
  const [x, y] = target.point;
  const scale = Math.min(1, ...region.targets.filter(other => other !== target).map(other => Math.max(
    2 * Math.abs(other.point[0] - x) / (target.width + other.width),
    2 * Math.abs(other.point[1] - y) / (target.height + other.height),
  )));
  const height = Math.min(target.height * scale, 2 * (y - region.top), 2 * (region.bottom - y));
  const regionHeight = region.bottom - region.top;
  return {
    left: `${100 * x / muralWidth}%`, top: `${100 * (y - region.top) / regionHeight}%`,
    width: `${100 * target.width * scale / muralWidth}%`, height: `${100 * height / regionHeight}%`,
  };
}

export function ReviewLibraryExhibitLink({exhibit, style, horizontalPosition, selection, revealedPainting, karma}: {
  exhibit: Pick<LibraryExhibit, 'title' | 'byline' | 'category' | 'object' | 'href'>
  style: React.CSSProperties
  horizontalPosition: number
  selection?: string
  revealedPainting?: React.CSSProperties
  karma?: number
}) {
  const classes = useStyles(styles);
  const category = selection ?? categoryLabel(exhibit.category);
  const tier = cardTier(exhibit.category);
  return <a className={classNames(classes.hotspot, classes.object)} style={style}
    href={exhibit.href} target="_blank" rel="noopener noreferrer"
    aria-label={[`${exhibit.title}, by ${exhibit.byline}.`, category && `${category}.`, `${exhibit.object}. Opens in a new tab.`].filter(Boolean).join(' ')}>
    {revealedPainting && <span aria-hidden="true" className={classes.reveal}>
      <span className={classes.revealedPainting} style={revealedPainting} />
    </span>}
    <span aria-hidden="true" className={classNames(classes.caption, tier !== 'plain' && classes[tier], horizontalPosition < .34 && classes.alignLeft, horizontalPosition > .64 && classes.alignRight)}>
      {tier !== 'modest' && category && <span className={classes.kicker}>{category}</span>}
      <span className={classes.title}>{exhibit.title}</span>
      <span className={classes.byline}>
        <span>by {exhibit.byline}</span>
        {karma !== undefined && <span>{karma}</span>}
      </span>
    </span>
  </a>;
}

export function PaintedYearLink({year, style}: {year: number, style: React.CSSProperties}) {
  const classes = useStyles(styles);
  const {href, label} = yearDestination(year);
  return <a className={classNames(classes.hotspot, classes.year)}
    style={style} href={href} aria-label={label} title={label} />;
}

function ReviewLibraryFloor({region, view}: {region: FloorRegion, view: LibraryView}) {
  const classes = useStyles(styles);
  const {floor, top, bottom} = region;
  const height = muralHeights[view];
  const yearLink = typeof floor.year === 'number' ? yearDestination(floor.year) : null;
  return <section className={classes.floor} aria-label={yearLink?.label ?? "Eliezer Yudkowsky’s early influences"}
    style={{top: `${100 * top / height}%`, height: `${100 * (bottom - top) / height}%`}}>
    {typeof floor.year === 'number' && region.yearTarget &&
      <PaintedYearLink year={floor.year} style={targetStyle(region.yearTarget, region)} />}
    {floor.exhibits.map((exhibit, index) => <ReviewLibraryExhibitLink key={exhibit.href} exhibit={exhibit}
      style={targetStyle(region.objects[index], region)} horizontalPosition={region.objects[index].point[0] / muralWidth} />)}
    <ReviewLibraryExplore year={floor.year} />
  </section>;
}

export function ReviewLibraryFloors({view}: {view: LibraryView}) {
  return <>{regions[view].map(region => <ReviewLibraryFloor key={region.floor.year} region={region} view={view} />)}</>;
}
