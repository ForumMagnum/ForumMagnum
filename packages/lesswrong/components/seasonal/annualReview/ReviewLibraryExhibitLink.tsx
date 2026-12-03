import React from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { publishedReviewYears } from '@/lib/reviewUtils';
import { reviewWinnerSectionsInfo } from '@/lib/reviewWinnerSections';
import LWTooltip from '@/components/common/LWTooltip';
import { Link } from '@/lib/reactRouterWrapper';
import { useTracking } from '@/lib/analyticsEvents';
import qs from 'qs';
import type { LibraryExhibit } from './reviewLibraryExhibits';
import { ReviewLibraryExplore } from './ReviewLibraryExplore';
import { ReviewLibraryAnalyticsBadge } from './ReviewLibraryAnalytics';
import { useHover } from '@/components/common/withHover';

const hoverHighlight = 'var(--review-library-hover-highlight, 1)';

const styles = defineStyles('ReviewLibraryExhibitLink', (theme: ThemeType) => {
  const focusRing = { outline: `2px solid ${theme.palette.panelBackground.default}`, boxShadow: `0 0 0 3px ${theme.palette.review.winner}` };
  const gold = (percent: number) => `color-mix(in srgb, ${theme.palette.review.winner} ${percent}%, transparent)`;
  const glow = (percent: number) => `color-mix(in srgb, ${theme.palette.panelBackground.reviewGold} ${percent}%, transparent)`;
  const opaque = theme.palette.text.alwaysBlack;
  return {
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
        background: `radial-gradient(closest-side, ${glow(40)}, ${glow(24)} 60%, transparent)`,
        backdropFilter: 'brightness(1.25) saturate(1.4)',
        maskImage: `radial-gradient(closest-side, ${opaque} 55%, transparent)`,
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
        maskImage: `radial-gradient(closest-side, ${opaque} 62%, color-mix(in srgb, ${opaque} 50%, transparent) 82%, transparent)`,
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
      color: theme.palette.text.primary, background: theme.palette.panelBackground.default, border: theme.palette.border.faint, borderRadius: 2,
      boxShadow: `0 1px 2px ${theme.palette.boxShadowColor(.1)}, 0 8px 22px ${theme.palette.boxShadowColor(.16)}`,
      font: `normal 15px/1.28 ${theme.palette.fonts.headerStack}`, textAlign: 'left', pointerEvents: 'none',
      opacity: 0, visibility: 'hidden', transition: 'opacity 80ms, visibility 80ms',
    },
    alignLeft: { left: 0, transform: 'none' },
    alignRight: { left: 'auto', right: 0, transform: 'none' },
    badge: { top: -6, right: -6 },
    kicker: {
      display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12,
      font: `600 8.5px/1.2 ${theme.palette.fonts.sansSerifStack}`, letterSpacing: '.13em', textTransform: 'uppercase', color: theme.palette.text.dim3,
    },
    kickerCategory: { fontWeight: 500, opacity: .78, textAlign: 'right' },
    title: { textWrap: 'balance' },
    byline: {
      display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 14,
      font: `400 12.5px/1.3 ${theme.palette.fonts.sansSerifStack}`, color: theme.palette.greyAlpha(.66),
    },
    laureate: {
      padding: '13px 17px 13px', maxWidth: 'min(260px, 70cqw)', gap: 6,
      background: `linear-gradient(${theme.palette.panelBackground.default}, ${theme.palette.background.default})`, border: `1px solid ${gold(70)}`,
      boxShadow: `inset 0 0 0 3px ${theme.palette.panelBackground.default}, inset 0 0 0 4px ${gold(40)}, 0 1px 2px ${theme.palette.boxShadowColor(.12)}, 0 12px 28px ${theme.palette.boxShadowColor(.22)}`,
      '& $title': { fontSize: 17, lineHeight: 1.22 },
      '& $kicker': { color: theme.palette.review.winner, '& > :first-child::before': { content: '"◆"', marginRight: 6, fontSize: 6.5, verticalAlign: '.2em' } },
    },
  };
});

function yearDestination(year: number) {
  if (publishedReviewYears.has(year)) {
    return { href: `/bestoflesswrong?year=${year}&category=all#year-category-section`, label: `Best of LessWrong ${year}` };
  }
  const allPostsQuery = {
    after: `${year}-01-01`, before: `${year + 1}-01-01`, timeframe: 'allTime', filter: 'all', sortedBy: 'topAdjusted',
  };
  return { href: `/allPosts?${qs.stringify(allPostsQuery)}`, label: `Top posts of ${year} by adjusted karma` };
}

export function ReviewLibraryExhibitLink({exhibit, style, horizontalPosition}: {
  exhibit: LibraryExhibit
  style: React.CSSProperties
  horizontalPosition: number
}) {
  const classes = useStyles(styles);
  const { captureEvent } = useTracking({eventType: "linkClicked", eventProps: {to: exhibit.href, reviewLibraryTarget: exhibit.href}});
  const { eventHandlers } = useHover({eventProps: {reviewLibraryTarget: exhibit.href}});
  const category = exhibit.category && reviewWinnerSectionsInfo[exhibit.category].title;
  return <a className={classNames(classes.hotspot, classes.object)} style={style}
    href={exhibit.href} target="_blank" rel="noopener noreferrer" {...eventHandlers}
    onMouseDown={event => captureEvent(undefined, {buttonPressed: event.button})}
    aria-label={[`${exhibit.title}, by ${exhibit.byline}.`, category && `${category}.`, `${exhibit.object}. Opens in a new tab.`].filter(Boolean).join(' ')}>
    <span aria-hidden="true" className={classNames(classes.caption, category && classes.laureate, horizontalPosition < .34 && classes.alignLeft, horizontalPosition > .64 && classes.alignRight)}>
      {category && <span className={classes.kicker}>
        <span>Best of LW</span>
        <span className={classes.kickerCategory}>{category}</span>
      </span>}
      <span className={classes.title}>{exhibit.title}</span>
      <span className={classes.byline}>by {exhibit.byline}</span>
    </span>
    <ReviewLibraryAnalyticsBadge target={exhibit.href} className={classes.badge} />
  </a>;
}

export function PaintedYearEntrance({year, style}: {year: number, style: React.CSSProperties}) {
  const classes = useStyles(styles);
  return <span className={classNames(classes.hotspot, classes.year)} style={style}>
    <ReviewLibraryExplore floor={year} analyticsTarget={`${year}:inscription`} />
  </span>;
}

export function PaintedYearLink({year, style}: {year: number, style: React.CSSProperties}) {
  const classes = useStyles(styles);
  const {href, label} = yearDestination(year);
  return <span className={classNames(classes.hotspot, classes.year)} style={style}>
    <LWTooltip title={label} placement="top" As="span" inlineBlock={false} className={classes.fill}>
      <Link className={classes.fill} to={href} aria-label={label} />
    </LWTooltip>
  </span>;
}
