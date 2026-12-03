import React from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { publishedReviewYears } from '@/lib/reviewUtils';
import { reviewWinnerSectionsInfo } from '@/lib/reviewWinnerSections';
import LWTooltip from '@/components/common/LWTooltip';
import { Link } from '@/lib/reactRouterWrapper';
import { getAllPostsUrl, usePrefetchAllTimePosts } from '@/components/posts/usePrefetchAllTimePosts';
import type { LibraryExhibit } from './reviewLibraryExhibits';

const ink = '#2b2520';
const hoverHighlight = 'var(--review-library-hover-highlight, 1)';
const serif = 'ETBookRoman, warnock-pro, Palatino, "Palatino Linotype", Georgia, serif';
const gillSans = 'gill-sans-nova, "Gill Sans", "Gill Sans MT", sans-serif';

const styles = defineStyles('ReviewLibraryExhibitLink', () => ({
  hotspot: {
    position: 'absolute', zIndex: 1, transform: 'translate(-50%, -50%)',
    display: 'block', borderRadius: '35%', textDecoration: 'none',
    '&:hover, &:focus-visible': { zIndex: 3, opacity: 1, outline: 'none' },
    '&:focus-visible': { outline: '2px solid #fff4bb', boxShadow: '0 0 0 3px #5b4733' },
  },
  year: {
    zIndex: 2,
    '&::before': {
      content: '""', position: 'absolute', inset: '-45% -22%', pointerEvents: 'none',
      background: 'radial-gradient(closest-side, rgba(255,226,150,.3), rgba(255,226,150,.18) 60%, transparent)',
      backdropFilter: 'brightness(1.25) saturate(1.4)',
      maskImage: 'radial-gradient(closest-side, #000 55%, transparent)',
      opacity: 0, transition: 'opacity 60ms',
    },
    '&:hover::before, &:has(:focus-visible)::before': { opacity: hoverHighlight },
    '& a:focus-visible': { outline: '2px solid #fff4bb', boxShadow: '0 0 0 3px #5b4733' },
    '@media (prefers-reduced-motion: reduce)': { '&::before': { transition: 'none' } },
  },
  fill: { display: 'block', width: '100%', height: '100%', borderRadius: 'inherit' },
  object: {
    '&::before': {
      content: '""', position: 'absolute', inset: '-14%', pointerEvents: 'none',
      background: 'radial-gradient(ellipse, rgba(253,222,141,.5), rgba(255,227,143,.23) 45%, transparent 74%)',
      opacity: 0, transition: 'opacity 60ms',
    },
    '&:hover::before, &:focus-visible::before': { opacity: hoverHighlight },
    '&:hover $caption, &:focus-visible $caption': { opacity: 1, visibility: 'visible', transition: 'none' },
    '&:hover $reveal, &:focus-visible $reveal': { opacity: hoverHighlight },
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
  revealedPainting: { position: 'absolute', backgroundSize: '100% 100%', maskImage: 'var(--review-library-bottom-fade)' },
  alignLeft: { left: 0, transform: 'none' },
  alignRight: { left: 'auto', right: 0, transform: 'none' },
  kicker: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12,
    font: `600 8.5px/1.2 ${gillSans}`, letterSpacing: '.13em', textTransform: 'uppercase', color: '#8a7759',
  },
  kickerCategory: { fontWeight: 500, opacity: .78, textAlign: 'right' },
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
    '& $kicker': { color: '#8a6a2c', '& > :first-child::before': { content: '"◆"', marginRight: 6, fontSize: 6.5, verticalAlign: '.2em' } },
  },
  sequences: {
    padding: '13px 17px 13px', maxWidth: 'min(260px, 70cqw)', gap: 6,
    background: 'linear-gradient(#fcfdfe, #f1f4f8)', border: '1px solid #93a6bb',
    boxShadow: 'inset 0 0 0 3px #fcfdfe, inset 0 0 0 4px rgba(70,95,125,.35), 0 1px 2px rgba(20,35,55,.12), 0 12px 28px rgba(20,35,55,.2)',
    '& $title': { fontSize: 17, lineHeight: 1.22 },
    '& $kicker': { color: '#3e5671', '& > :first-child::before': { content: '"◆"', marginRight: 6, fontSize: 6.5, verticalAlign: '.2em' } },
  },
  modest: {
    padding: '6px 10px 7px', maxWidth: 'min(210px, 60cqw)', gap: 2,
    background: '#fffdf9', border: '1px solid rgba(60,45,30,.12)', boxShadow: '0 1px 4px rgba(40,30,20,.12)',
    '& $title': { fontSize: 13.5 },
    '& $byline': { fontSize: 11.5 },
  },
}), { allowNonThemeColors: true });

function yearDestination(year: number) {
  if (publishedReviewYears.has(year)) {
    return { href: `/bestoflesswrong?year=${year}&category=all#year-category-section`, label: `Best of LessWrong ${year}` };
  }
  const allPostsQuery = {
    after: `${year}-01-01`, before: `${year + 1}-01-01`, timeframe: 'allTime', filter: 'all', sortedBy: 'topAdjusted', limit: '50',
  };
  return { href: getAllPostsUrl(allPostsQuery), label: `Top 50 posts of ${year} by adjusted karma`, allPostsQuery };
}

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

export function ReviewLibraryExhibitLink({exhibit, style, horizontalPosition, revealedPainting, karma}: {
  exhibit: LibraryExhibit
  style: React.CSSProperties
  horizontalPosition: number
  revealedPainting?: React.CSSProperties
  karma?: number
}) {
  const classes = useStyles(styles);
  const category = categoryLabel(exhibit.category);
  const tier = cardTier(exhibit.category);
  return <a className={classNames(classes.hotspot, classes.object)} style={style}
    href={exhibit.href} target="_blank" rel="noopener noreferrer"
    aria-label={[`${exhibit.title}, by ${exhibit.byline}.`, category && `${category}.`, `${exhibit.object}. Opens in a new tab.`].filter(Boolean).join(' ')}>
    {revealedPainting && <span aria-hidden="true" className={classes.reveal}>
      <span className={classes.revealedPainting} style={revealedPainting} />
    </span>}
    <span aria-hidden="true" className={classNames(classes.caption, tier !== 'plain' && classes[tier], horizontalPosition < .34 && classes.alignLeft, horizontalPosition > .64 && classes.alignRight)}>
      {tier === 'laureate' && category && <span className={classes.kicker}>
        <span>Best of LW</span>
        <span className={classes.kickerCategory}>{category}</span>
      </span>}
      {tier === 'sequences' && category && <span className={classes.kicker}><span>{category}</span></span>}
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
  const prefetchAllTimePosts = usePrefetchAllTimePosts();
  const {href, label, allPostsQuery} = yearDestination(year);
  const prefetch = allPostsQuery ? () => prefetchAllTimePosts(allPostsQuery) : undefined;
  return <span className={classNames(classes.hotspot, classes.year)} style={style}>
    <LWTooltip title={label} placement="top" As="span" inlineBlock={false} className={classes.fill}>
      <Link className={classes.fill} to={href} aria-label={label} onMouseEnter={prefetch} />
    </LWTooltip>
  </span>;
}
