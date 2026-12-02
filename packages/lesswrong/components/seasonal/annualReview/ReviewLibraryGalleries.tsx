import React, { useCallback, useState } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useObserver } from '@/components/hooks/useObserver';
import { ReviewLibraryExplore } from './ReviewLibraryExplore';
import { ReviewLibraryExhibitLink, yearDestination } from './ReviewLibraryFloor';
import { galleryPanels, type GalleryPanel, type GalleryPlaque, type GalleryPoint, type ReviewGallery } from './reviewLibraryGalleriesData';

const styles = defineStyles('ReviewLibraryGalleries', () => ({
  stack: {
    width: '100%', overflowX: 'clip', containerType: 'inline-size',
    '--review-gallery-floor-height': 'clamp(42.5cqw, calc((100svh - var(--header-height)) * .32), 57cqw)',
    '&:focus-within $picture': { opacity: 1 },
    '@media (hover: hover)': { '&:hover $picture': { opacity: 1 } },
  },
  panel: { position: 'relative', width: '100%' },
  loadRegion: { position: 'absolute', inset: 'max(-640px, -72svh) 0 0', pointerEvents: 'none' },
  floor: {
    position: 'absolute', left: 0, right: 0, scrollMarginTop: 'var(--header-height)',
    pointerEvents: 'none', '& a': { pointerEvents: 'auto' },
  },
  entrance: { position: 'absolute', inset: 0 },
  picture: {
    position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', pointerEvents: 'none',
    maskImage: 'linear-gradient(to right, transparent, #000 5%)', opacity: 'max(.60, var(--review-art-opacity, 1))',
    transition: 'opacity 180ms ease-out',
    '& img': { width: '100%', height: '100%', display: 'block' },
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  },
  lettering: { display: 'block', position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', zIndex: 4 },
  sign: {
    '& polygon': { fill: 'transparent' },
    '&:hover polygon, &:focus-visible polygon': { fill: '#fff3cb25', stroke: '#fff0b2', strokeWidth: 3 },
    '&:focus-visible': { outline: 'none' },
    '& text': { pointerEvents: 'none' },
  },
  inscription: {
    fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 600,
    paintOrder: 'stroke', strokeWidth: .018, strokeLinejoin: 'round',
  },
}), { allowNonThemeColors: true });

function glyphMatrix([tl, tr, br, bl]: GalleryPlaque, index: number, length: number) {
  const u = .12 + (.76 * (index + .5) / length);
  const xTop = tl[0] + ((tr[0] - tl[0]) * u);
  const yTop = tl[1] + ((tr[1] - tl[1]) * u);
  const xDown = (bl[0] + ((br[0] - bl[0]) * u)) - xTop;
  const yDown = (bl[1] + ((br[1] - bl[1]) * u)) - yTop;
  const dx = (tr[0] - tl[0] + br[0] - bl[0]) * .70 / length;
  const dy = (tr[1] - tl[1] + br[1] - bl[1]) * .70 / length;
  const glyphHeight = Math.abs(yDown) < (tr[0] - tl[0]) * .38 ? 1.3 : 1;
  return `matrix(${dx} ${dy} ${xDown * glyphHeight} ${yDown * glyphHeight} ${xTop + (.5 * xDown)} ${yTop + (.5 * yDown)})`;
}

function YearInscription({floor, width, top, height}: { floor: ReviewGallery, width: number, top: number, height: number }) {
  const classes = useStyles(styles);
  const text = floor.year === 'basement' ? 'Stacks' : String(floor.year);
  const lightInk = floor.ink === 'light';
  const inscription = <g className={classes.inscription} aria-hidden="true" fill={lightInk ? '#fff1c9' : '#342d26'}
    stroke={lightInk ? '#25211b' : '#fff5d8'}>
    {Array.from(text, (letter, i) => <text key={i} transform={glyphMatrix(floor.plaque, i, text.length)}
      fontSize=".79"
      textAnchor="middle" dominantBaseline="central">{letter}</text>)}
  </g>;
  const link = floor.year === 'basement' ? null : yearDestination(floor.year);
  return <svg className={classes.lettering} viewBox={`0 ${top} ${width} ${height}`} preserveAspectRatio="none">
    {link
      ? <a href={link.href} aria-label={link.label} className={classes.sign}>
        <title>{link.label}</title><polygon points={floor.plaque.map(([x, y]) => `${x},${y}`).join(' ')} />{inscription}
      </a>
      : inscription}
  </svg>;
}

const imageSizes = '(min-width: 1800px) 45vw, (min-width: 1440px) 37vw, 32vw';
const spacer = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
function GalleryFloor({floor, panel, nextFloor}: { floor: ReviewGallery, panel: GalleryPanel, nextFloor?: ReviewGallery }) {
  const classes = useStyles(styles);
  const upperEdge: GalleryPoint[] = floor.upperEdge ?? [[0, floor.top], [panel.width, floor.top]];
  const lowerEdge: GalleryPoint[] = nextFloor?.upperEdge ?? [[0, floor.bottom], [panel.width, floor.bottom]];
  const top = Math.min(...upperEdge.map(point => point[1]));
  const bottom = Math.max(...lowerEdge.map(point => point[1]));
  const height = bottom - top;
  const boundary = upperEdge.concat([...lowerEdge].reverse()).map(([x, y]) => `${100 * x / panel.width}% ${100 * (y - top) / height}%`);
  return <section id={`review-library-${floor.year}`} className={classes.floor} data-review-gallery={floor.year}
    style={{top: `${100 * top / panel.height}%`, height: `${100 * height / panel.height}%`}}
    aria-label={floor.year === 'basement' ? 'The Stacks, early influences on LessWrong' : `The ${floor.year} library`}>
    <YearInscription floor={floor} width={panel.width} top={top} height={height} />
    {floor.exhibits.map(exhibit => {
      const x = exhibit.center[0] / panel.width;
      return <ReviewLibraryExhibitLink key={exhibit.href} exhibit={exhibit} horizontalPosition={x} selection={exhibit.selection}
        style={{
          left: `${100 * x}%`, top: `${100 * (exhibit.center[1] - top) / height}%`,
          width: `${100 * exhibit.size[0] / panel.width}%`, height: `${100 * exhibit.size[1] / height}%`,
        }} />;
    })}
    <div className={classes.entrance} style={{clipPath: `polygon(${boundary.join(', ')})`}}>
      <ReviewLibraryExplore year={floor.year} courtyard />
    </div>
  </section>;
}

function PaintedGalleryPanel({panel, first}: { panel: GalleryPanel, first: boolean }) {
  const classes = useStyles(styles);
  const [visible, setVisible] = useState(first);
  const showArt = useCallback(() => setVisible(true), []);
  const ref = useObserver<HTMLDivElement>({ onEnter: showArt, maxTriggers: 1, threshold: 0 });
  const dir = `/annual-review/2025/triptych/${panel.id}`;
  const sizes = first ? imageSizes : `auto, ${imageSizes}`;
  const media = visible ? '(min-width: 1200px)' : 'not all';
  return <div className={classes.panel} data-review-panel={panel.id}
    style={{height: `calc(var(--review-gallery-floor-height) * ${panel.floors.length})`}}>
    <div ref={ref} className={classes.loadRegion} aria-hidden="true" />
    <picture className={classes.picture}>
      <source media={media} type="image/avif" sizes={sizes} srcSet={`${dir}/480.avif 480w, ${dir}/960.avif 960w`} />
      <source media={media} type="image/webp" sizes={sizes} srcSet={`${dir}/480.webp 480w, ${dir}/960.webp 960w`} />
      <img width={panel.width} height={panel.height} alt="" src={spacer}
        decoding="async" loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : undefined} />
    </picture>
    {panel.floors.map((floor, i) => <GalleryFloor key={floor.year} floor={floor} panel={panel} nextFloor={panel.floors[i + 1]} />)}
  </div>;
}

export default function ReviewLibraryGalleries() {
  const classes = useStyles(styles);
  return <div className={classes.stack}>{galleryPanels.map((panel, i) => <PaintedGalleryPanel key={panel.id} panel={panel} first={i === 0} />)}</div>;
}
