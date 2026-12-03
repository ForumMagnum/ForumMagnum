import React from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { publishedReviewYears } from '@/lib/reviewUtils';
import { reviewWinnerSectionsInfo } from '@/lib/reviewWinnerSections';
import LWTooltip from '@/components/common/LWTooltip';
import { Link } from '@/lib/reactRouterWrapper';
import { getAllPostsUrl, usePrefetchAllTimePosts } from '@/components/posts/usePrefetchAllTimePosts';
import { ALL_TIME_POSTS_LIMIT } from '@/components/posts/allPostsQueryParams';
import type { LibraryExhibit } from './reviewLibraryExhibits';
import { ReviewLibraryExplore } from './ReviewLibraryExplore';

const ink = '#2b2520';
const hoverHighlight = 'var(--review-library-hover-highlight, 1)';
const serif = 'ETBookRoman, warnock-pro, Palatino, "Palatino Linotype", Georgia, serif';
const focusRing = { outline: '2px solid #fff4bb', boxShadow: '0 0 0 3px #5b4733' };
const gillSans = 'gill-sans-nova, "Gill Sans", "Gill Sans MT", sans-serif';

const styles = defineStyles('ReviewLibraryExhibitLink', () => ({
  hotspot: {
    position: 'absolute', zIndex: 1, transform: 'translate(-50%, -50%)',
    display: 'block', borderRadius: '35%', textDecoration: 'none',
    '&:hover, &:focus-visible': { zIndex: 3, opacity: 1, outline: 'none' },
    '&:focus-visible': focusRing,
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
    '& a:focus-visible': focusRing,
    '@media (prefers-reduced-motion: reduce)': { '&::before': { transition: 'none' } },
  },
  fill: { display: 'block', width: '100%', height: '100%', borderRadius: 'inherit' },
  object: {
    '&::before': {
      content: '""', position: 'absolute', inset: '-8%', pointerEvents: 'none',
      backdropFilter: 'saturate(1.6) brightness(1.1) contrast(1.05)',
      maskImage: 'radial-gradient(closest-side, #000 62%, rgba(0,0,0,.5) 82%, transparent)',
      opacity: 0, transition: 'opacity 220ms ease-out',
    },
    '&:hover::before, &:focus-visible::before': { opacity: hoverHighlight },
    '&:hover $caption, &:focus-visible $caption': { opacity: 1, visibility: 'visible', transition: 'none' },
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
}), { allowNonThemeColors: true });

function yearDestination(year: number) {
  if (publishedReviewYears.has(year)) {
    return { href: `/bestoflesswrong?year=${year}&category=all#year-category-section`, label: `Best of LessWrong ${year}` };
  }
  const allPostsQuery = {
    after: `${year}-01-01`, before: `${year + 1}-01-01`, timeframe: 'allTime', filter: 'all', sortedBy: 'topAdjusted',
  };
  return { href: getAllPostsUrl(allPostsQuery), label: `Top ${ALL_TIME_POSTS_LIMIT} posts of ${year} by adjusted karma`, allPostsQuery };
}

function categoryLabel(category: LibraryExhibit['category']): string | undefined {
  switch (category) {
    case 'companion':
    case 'archive':
    case 'sequences':
    case 'foundation':
      return undefined;
    default:
      return reviewWinnerSectionsInfo[category].title;
  }
}

export function ReviewLibraryExhibitLink({exhibit, style, horizontalPosition}: {
  exhibit: LibraryExhibit
  style: React.CSSProperties
  horizontalPosition: number
}) {
  const classes = useStyles(styles);
  const category = categoryLabel(exhibit.category);
  return <a className={classNames(classes.hotspot, classes.object)} style={style}
    href={exhibit.href} target="_blank" rel="noopener noreferrer"
    aria-label={[`${exhibit.title}, by ${exhibit.byline}.`, category && `${category}.`, `${exhibit.object}. Opens in a new tab.`].filter(Boolean).join(' ')}>
    <span aria-hidden="true" className={classNames(classes.caption, category && classes.laureate, horizontalPosition < .34 && classes.alignLeft, horizontalPosition > .64 && classes.alignRight)}>
      {category && <span className={classes.kicker}>
        <span>Best of LW</span>
        <span className={classes.kickerCategory}>{category}</span>
      </span>}
      <span className={classes.title}>{exhibit.title}</span>
      <span className={classes.byline}>by {exhibit.byline}</span>
    </span>
  </a>;
}

export function PaintedYearEntrance({year, style}: {year: number, style: React.CSSProperties}) {
  const classes = useStyles(styles);
  return <span className={classNames(classes.hotspot, classes.year)} style={style}>
    <ReviewLibraryExplore floor={year} />
  </span>;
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
