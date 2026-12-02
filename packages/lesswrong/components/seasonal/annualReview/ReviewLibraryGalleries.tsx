import React, { useCallback, useState } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useObserver } from '@/components/hooks/useObserver';
import { ReviewLibraryExplore } from './ReviewLibraryExplore';
import { ReviewLibraryExhibitLink, yearDestination } from './ReviewLibraryFloor';
import { reviewGalleries, type ReviewGallery, type GalleryPlaque } from './reviewLibraryGalleriesData';

const styles = defineStyles('ReviewLibraryGalleries', () => ({
  stack: {
    width: '100%', overflowX: 'clip', containerType: 'inline-size',
    '&:focus-within $picture': { opacity: 1 },
    '@media (hover: hover)': { '&:hover $picture': { opacity: 1 } },
  },
  floor: {
    position: 'relative', isolation: 'isolate', containerType: 'size', scrollMarginTop: 'var(--header-height)',
    height: 'min(calc((100svh - var(--header-height)) * .32), 57cqw)',
    '&:focus-within, &:hover': { zIndex: 1 },
  },
  crop: {
    position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none',
    maskImage: 'linear-gradient(to right, transparent, #000 5%)',
  },
  plane: {
    position: 'absolute', top: 0, height: '100%', left: '55%', transform: 'translateX(-55%)',
    pointerEvents: 'none', '& a': { pointerEvents: 'auto' },
  },
  objects: { zIndex: 1 },
  picture: {
    display: 'block', width: '100%', height: '100%', opacity: 'max(.60, var(--review-art-opacity, 1))',
    transition: 'opacity 180ms ease-out',
    '& img': { width: '100%', height: '100%', display: 'block' },
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  },
  lettering: { display: 'block', position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' },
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
  return `matrix(${dx} ${dy} ${xDown} ${yDown} ${xTop + (.5 * xDown)} ${yTop + (.5 * yDown)})`;
}

function YearInscription({floor}: { floor: ReviewGallery }) {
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
  return <svg className={classes.lettering} viewBox={`0 0 ${floor.width} ${floor.height}`} preserveAspectRatio="none">
    {link
      ? <a href={link.href} aria-label={link.label} className={classes.sign}>
        <title>{link.label}</title><polygon points={floor.plaque.map(([x, y]) => `${x},${y}`).join(' ')} />{inscription}
      </a>
      : inscription}
  </svg>;
}

const imageSizes = '(min-width: 1800px) 45vw, (min-width: 1440px) 37vw, 32vw';
const spacer = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
const minVerticalScale = .85;
const maxVerticalScale = 1.15;

function GalleryArt({floor, first}: { floor: ReviewGallery, first: boolean }) {
  const classes = useStyles(styles);
  const dir = `/annual-review/2025/galleries/${floor.year}`;
  const sizes = first ? imageSizes : `auto, ${imageSizes}`;
  return <picture className={classes.picture}>
    <source media="(min-width: 1200px)" type="image/avif" sizes={sizes} srcSet={`${dir}/480.avif 480w, ${dir}/960.avif 960w`} />
    <source media="(min-width: 1200px)" type="image/webp" sizes={sizes} srcSet={`${dir}/480.webp 480w, ${dir}/960.webp 960w`} />
    <img width={floor.width} height={floor.height} alt="" src={spacer}
      decoding="async" loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : undefined} />
  </picture>;
}

function GalleryFloor({floor, index}: { floor: ReviewGallery, index: number }) {
  const classes = useStyles(styles);
  const [visible, setVisible] = useState(index < 3);
  const showArt = useCallback(() => setVisible(true), []);
  const ref = useObserver<HTMLElement>({ onEnter: showArt, maxTriggers: 1, threshold: 0 });
  const nativeRatio = floor.width / floor.height;
  const minHeight = `${100 * minVerticalScale / nativeRatio}cqw`;
  const plane = { width: `max(100%, ${100 * nativeRatio / maxVerticalScale}cqh)` };
  return <section ref={ref} id={`review-library-${floor.year}`} className={classes.floor} data-review-gallery={floor.year}
    style={{minHeight}}
    aria-label={floor.year === 'basement' ? 'The Stacks, early influences on LessWrong' : `The ${floor.year} library`}>
    <div className={classes.crop}>
      <div className={classes.plane} style={plane}>{visible && <GalleryArt floor={floor} first={index === 0} />}</div>
    </div>
    <div className={classNames(classes.plane, classes.objects)} style={plane}>
      <YearInscription floor={floor} />
      {floor.exhibits.map(exhibit => {
        const x = exhibit.center[0] / floor.width;
        return <ReviewLibraryExhibitLink key={exhibit.href} exhibit={exhibit} horizontalPosition={x} selection={exhibit.selection}
          style={{
            left: `${100 * x}%`, top: `${100 * exhibit.center[1] / floor.height}%`,
            width: `${100 * exhibit.size[0] / floor.width}%`, height: `${100 * exhibit.size[1] / floor.height}%`,
          }} />;
      })}
    </div>
    <ReviewLibraryExplore year={floor.year} courtyard />
  </section>;
}

export default function ReviewLibraryGalleries() {
  const classes = useStyles(styles);
  return <div className={classes.stack}>{reviewGalleries.map((floor, i) => <GalleryFloor key={floor.year} floor={floor} index={i} />)}</div>;
}
