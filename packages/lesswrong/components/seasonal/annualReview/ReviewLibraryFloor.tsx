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
    position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%)',
    width: 'max-content', maxWidth: 'min(230px, 65cqw)', padding: '9px 12px',
    color: '#2b2520', background: '#fff', border: '1px solid rgba(60,45,30,.12)',
    boxShadow: '0 4px 16px rgba(40,30,20,.2)',
    borderRadius: 3, font: 'normal 15px/1.25 Georgia, serif', pointerEvents: 'none',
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
  byline: { display: 'block', marginTop: 4, font: 'normal 12px/1.35 system-ui, sans-serif', opacity: .7 },
  category: { display: 'block', marginTop: 5, color: '#8a6d3b', opacity: .85, font: '500 10px/1.35 system-ui, sans-serif', letterSpacing: '.06em', textTransform: 'uppercase' },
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

function categoryLabel(category: LibraryExhibit['category']) {
  switch (category) {
    case 'companion': return 'Companion essay';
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
  const sparse = exhibit.category === 'archive' || exhibit.category === 'foundation';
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

export function ReviewLibraryExhibitLink({exhibit, style, horizontalPosition, selection, revealedPainting}: {
  exhibit: Pick<LibraryExhibit, 'title' | 'byline' | 'category' | 'object' | 'href'>
  style: React.CSSProperties
  horizontalPosition: number
  selection?: string
  revealedPainting?: React.CSSProperties
}) {
  const classes = useStyles(styles);
  const category = selection ?? categoryLabel(exhibit.category);
  return <a className={classNames(classes.hotspot, classes.object)} style={style}
    href={exhibit.href} target="_blank" rel="noopener noreferrer"
    aria-label={`${exhibit.title}, by ${exhibit.byline}. ${category}. ${exhibit.object}. Opens in a new tab.`}>
    {revealedPainting && <span aria-hidden="true" className={classes.reveal}>
      <span className={classes.revealedPainting} style={revealedPainting} />
    </span>}
    <span aria-hidden="true" className={classNames(classes.caption, horizontalPosition < .34 && classes.alignLeft, horizontalPosition > .64 && classes.alignRight)}>
      {exhibit.title}
      <span className={classes.byline}>by {exhibit.byline}</span>
      <span className={classes.category}>{category}</span>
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
