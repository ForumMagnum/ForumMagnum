import React from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { reviewWinnerSectionsInfo } from '@/lib/reviewWinnerSections';
import type { ReviewLibraryStorey } from './reviewLibraryArt';

const styles = defineStyles('ReviewLibraryFloor', () => ({
  floor: {
    position: 'relative', aspectRatio: '2', isolation: 'isolate',
    '&:hover, &:focus-within': { zIndex: 2 },
  },
  scene: { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' },
  paperEdge: {
    position: 'absolute', inset: 0, pointerEvents: 'none',
    background: 'linear-gradient(90deg, var(--page-background), transparent 7%)',
  },
  heading: {
    position: 'absolute', left: '5%', top: '2%', zIndex: 1, padding: '1px 13px 3px 0',
    font: 'italic clamp(21px, 4.4cqw, 33px)/1.15 Georgia, serif', color: '#473e31',
    background: 'radial-gradient(ellipse at 36% 52%, #fffaf0 35%, rgba(255,250,240,.9) 59%, transparent 77%)', margin: 0,
    '& a': { color: 'inherit' },
  },
  object: {
    position: 'absolute', width: '15%', height: '37%', transform: 'translate(-50%, -50%)',
    display: 'grid', placeItems: 'center', textDecoration: 'none',
    '&::before': {
      content: '""', position: 'absolute', inset: '-9% -18%', pointerEvents: 'none',
      background: 'radial-gradient(ellipse, rgba(255,223,133,.42), rgba(255,206,95,.28) 37%, transparent 72%)',
      mixBlendMode: 'screen', opacity: 0, transition: 'opacity 160ms',
    },
    '&:hover, &:focus-visible': { opacity: 1, zIndex: 3, outline: 'none' },
    '&:hover::before, &:focus-visible::before': { opacity: 1 },
    '&:hover $light, &:focus-visible $light': { background: '#fff9d3', boxShadow: '0 0 5px 2px #ffe193, 0 0 19px 4px #ffba4b' },
    '&:hover $caption, &:focus-visible $caption': { opacity: 1, visibility: 'visible' },
    '@media (prefers-reduced-motion: reduce)': { '&::before, & $caption': { transition: 'none' } },
  },
  light: {
    position: 'absolute', bottom: '4%', width: 6, height: 6, borderRadius: '50%',
    border: '1px solid #8c693c', background: '#ffebbd', boxShadow: '0 0 0 1px rgba(255,249,221,.75), 0 0 7px 2px #d79b4c',
  },
  caption: {
    position: 'absolute', bottom: '95%', left: '50%', transform: 'translateX(-50%)',
    width: 'max-content', maxWidth: 'min(240px, 64cqw)', padding: '9px 12px',
    color: '#fff8df', background: '#263633', boxShadow: '0 3px 12px #251e2040',
    borderRadius: 3, font: 'normal 15px/1.25 Georgia, serif', pointerEvents: 'none',
    opacity: 0, visibility: 'hidden', transition: 'opacity 140ms',
  },
  alignLeft: { left: 0, transform: 'none' },
  alignRight: { left: 'auto', right: 0, transform: 'none' },
  category: { display: 'block', color: '#e4c788', font: '600 10px/1.5 system-ui, sans-serif', marginBottom: 2, letterSpacing: '.06em', textTransform: 'uppercase' },
}), { allowNonThemeColors: true });

export function ReviewLibraryFloor({floor, view}: {floor: ReviewLibraryStorey, view: 'overhead' | 'elevation'}) {
  const classes = useStyles(styles);
  return <section className={classes.floor} aria-label={`Best of LessWrong ${floor.year}`}>
    <img className={classes.scene} src={`/annual-review/2025/${floor.year}-${view}.webp`} loading="lazy" decoding="async" alt="" />
    <div className={classes.paperEdge} />
    <h3 className={classes.heading}><a href={`/bestoflesswrong?year=${floor.year}&category=all#year-category-section`} aria-label={`Best of LessWrong ${floor.year}`}>{floor.year}</a></h3>
    {floor.exhibits.map(exhibit => {
      const [x, y] = exhibit[view];
      const category = exhibit.category === 'companion' ? 'Companion essay' : reviewWinnerSectionsInfo[exhibit.category].title;
      return <a key={exhibit.postId} className={classes.object} style={{left: `${x}%`, top: `${y}%`}}
        href={`/posts/${exhibit.postId}`} target="_blank" rel="noopener noreferrer"
        aria-label={`${exhibit.object} — ${exhibit.title} (${category}, opens in a new tab)`}>
        <span className={classes.light} />
        <span aria-hidden="true" className={classNames(classes.caption, x < 35 && classes.alignLeft, x > 65 && classes.alignRight)}>
          <span className={classes.category}>{category}</span>
          {exhibit.title}
        </span>
      </a>;
    })}
  </section>;
}
