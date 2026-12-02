import React, { useEffect, useRef, useState } from 'react';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { REVIEW_YEAR, reviewPostPath, type ReviewLibraryPhase } from '@/lib/reviewUtils';
import { allPostsParams } from '@/lib/collections/posts/helpers';
import { Link } from '@/lib/reactRouterWrapper';
import { useCurrentUser } from '@/components/common/withUser';
import { useDialog } from '@/components/common/withDialog';
import LoginPopup from '@/components/users/LoginPopup';
import { TARGET_REVIEWS_NUM, useWrittenReviewCount } from '@/components/review/ReviewProgressNominations';
import { useReviewVoteCount } from '@/components/review/ReviewProgressVoting';
import { TARGET_REVIEW_VOTING_NUM } from '@/lib/collections/reviewVotes/constants';
import { SuspenseWrapper } from '@/components/common/SuspenseWrapper';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';
import LWTooltip from '@/components/common/LWTooltip';
import qs from 'qs';
import { breakpoints } from '@/lib/breakpoints';
import OffsetReviewLibrary from './OffsetReviewLibrary';
import { ReviewLibraryWanderer } from './ReviewLibraryWanderer';

const leftEdgeFade = 'linear-gradient(to right, transparent, rgba(0,0,0,.08) 5%, rgba(0,0,0,.32) 13%, rgba(0,0,0,.72) 23%, #000 36%)';

const DISCUSSION_REVIEWS_NUM = 3;
const DISCUSSION_REVIEW_MIN_KARMA = 10;

const phases = {
  NOMINATIONS: {
    invitation: 'Write two nomination reviews',
    guidance: `Write ${TARGET_REVIEWS_NUM} short reviews about posts you found genuinely useful over the past 1-2 years – as much detail about the usefulness as you can.`,
    href: `/nominatePosts/${REVIEW_YEAR}?${qs.stringify(allPostsParams(REVIEW_YEAR))}`,
    Progress: NominationProgress,
  },
  REVIEWS: {
    invitation: 'Write three reviews',
    guidance: `Write ${DISCUSSION_REVIEWS_NUM} reviews of nominated posts that each earn ${DISCUSSION_REVIEW_MIN_KARMA}+ karma.`,
    href: `/quickReview/${REVIEW_YEAR}`,
    Progress: DiscussionProgress,
  },
  VOTING: {
    invitation: `Vote on ${TARGET_REVIEW_VOTING_NUM} posts`,
    guidance: `Vote on at least ${TARGET_REVIEW_VOTING_NUM} of the nominated posts.`,
    href: `/reviewVoting/${REVIEW_YEAR}`,
    Progress: VotingProgress,
  },
};

const ink = '#342f29';
const sepia = '#8a7759';
function paperWash(opacity: number) {
  return `color-mix(in srgb, var(--page-background) ${opacity * 100}%, transparent)`;
}
const pageGlow = '0 0 4px var(--page-background), 0 0 10px var(--page-background), 0 0 50px var(--page-background)';

const styles = defineStyles('AnnualReviewSidebarBanner', (theme: ThemeType) => ({
  rail: {
    gridArea: 'imageGap', minWidth: 0, alignSelf: 'start', containerType: 'inline-size',
    [breakpoints.down(1200)]: { display: 'none' },
  },
  composition: {
    position: 'relative', backgroundColor: 'var(--page-background)',
    '--offset-library-edge': leftEdgeFade,
  },
  library: {
    position: 'relative', isolation: 'isolate', colorScheme: 'light',
    '&::before': {
      content: '""', position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none',
      background: `radial-gradient(ellipse 44cqw 130px at 48% calc(1in + 75px), ${paperWash(.93)} 0%, ${paperWash(.88)} 50%, ${paperWash(.5)} 78%, transparent)`,
    },
    '&::after': {
      content: '""', position: 'absolute', top: 'min(100vh, calc(100% - 8cqw))', bottom: 0, width: '100%',
      zIndex: 1, pointerEvents: 'none',
      background: `linear-gradient(to bottom, transparent, ${paperWash(.9)} 100vh)`,
      transition: 'opacity 260ms ease-out',
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    '@media (hover: hover)': { '&:hover::after, &$onScrollbar::after': { opacity: 0 } },
    '&:has(:focus-visible)::after': { opacity: 0 },
  },
  onScrollbar: {},
  painting: {
    position: 'absolute', inset: 0, pointerEvents: 'none',
    '& picture, & img': { display: 'block', width: '100%' },
    '& img': { height: 'auto' },
  },
  paintedStrip: { maskImage: leftEdgeFade },
  intro: {
    position: 'absolute', inset: '1in 0 auto', zIndex: 3, padding: 'clamp(14px, 3.6cqw, 30px) 5%',
    display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center',
    color: `light-dark(${ink}, ${theme.palette.text.primary})`, textShadow: pageGlow,
    pointerEvents: 'none', '& a, & $guidance': { pointerEvents: 'auto' },
  },
  title: {
    ...theme.typography.headerStyle,
    margin: 0, fontWeight: 400, fontVariant: 'small-caps', fontSize: 'clamp(23px, 5.6cqw, 34px)',
    lineHeight: 1.1, letterSpacing: '.045em',
  },
  titleLink: {
    color: 'inherit', textDecoration: 'none',
  },
  guidance: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', width: 'min(78%, 17em)',
  },
  ornament: {
    display: 'flex', alignItems: 'center', gap: 'clamp(11px, 2.6cqw, 16px)',
    width: '100%', margin: 'clamp(11px, 2.6cqw, 16px) 0 clamp(9px, 2.2cqw, 13px)',
    color: sepia,
    '&::before, &::after': { content: '""', flex: 1, height: 1, background: 'currentColor', opacity: .55 },
    '&::before': { maskImage: 'linear-gradient(to right, transparent, #000)' },
    '&::after': { maskImage: 'linear-gradient(to left, transparent, #000)' },
  },
  diamond: {
    width: 15, height: 15, flex: 'none', transform: 'rotate(45deg)',
    border: '1px solid currentColor', boxShadow: `inset 0 0 0 2.5px var(--page-background), inset 0 0 0 3.5px rgba(138,119,89,.4), ${pageGlow}`,
    transition: 'background-color 300ms ease-out',
  },
  filledDiamond: {
    color: '#30483e', background: '#537066',
    boxShadow: `inset 0 0 0 2.5px #537066, inset 0 0 0 3.5px rgba(250,246,237,.45), ${pageGlow}`,
  },
  invitation: {
    ...theme.typography.postStyle,
    fontStyle: 'italic', fontSize: 'clamp(14px, 3.1cqw, 16px)', lineHeight: 1.3,
    color: 'inherit', opacity: .82,
    textDecoration: 'none',
    '&:hover, &:focus-visible': { opacity: 1 },
  },
}), { allowNonThemeColors: true });

function ProgressDiamonds({count, goal}: {count: number, goal: number}) {
  const classes = useStyles(styles);
  return <div className={classes.ornament} role="img" aria-label={`${Math.min(count, goal)} of ${goal} complete`}>
    {Array.from({length: goal}, (_, index) =>
      <span key={index} className={classNames(classes.diamond, index < count && classes.filledDiamond)} />)}
  </div>;
}

function NominationProgress() {
  return <ProgressDiamonds count={useWrittenReviewCount(REVIEW_YEAR)} goal={TARGET_REVIEWS_NUM} />;
}

function DiscussionProgress() {
  return <ProgressDiamonds count={useWrittenReviewCount(REVIEW_YEAR, DISCUSSION_REVIEW_MIN_KARMA)} goal={DISCUSSION_REVIEWS_NUM} />;
}

function VotingProgress() {
  return <ProgressDiamonds count={useReviewVoteCount(REVIEW_YEAR)} goal={TARGET_REVIEW_VOTING_NUM} />;
}

/** The library sits against the page scrollbar, which isn't part of the
 * library element, so moving onto the scrollbar would otherwise count as
 * leaving the library. */
function usePointerOnAdjacentScrollbar(node: React.RefObject<HTMLDivElement | null>) {
  const [onScrollbar, setOnScrollbar] = useState(false);
  useEffect(() => {
    const library = node.current;
    if (!library) return;
    const scrollbarEdge = () => document.documentElement.clientWidth;
    function leave(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return;
      const touchesScrollbar = library!.getBoundingClientRect().right >= scrollbarEdge() - 1;
      setOnScrollbar(touchesScrollbar && event.clientX >= scrollbarEdge() - 24);
    }
    function move(event: PointerEvent) {
      if (event.clientX < scrollbarEdge()) setOnScrollbar(false);
    }
    library.addEventListener('pointerleave', leave);
    document.addEventListener('pointermove', move, {passive: true});
    return () => {
      library.removeEventListener('pointerleave', leave);
      document.removeEventListener('pointermove', move);
    };
  }, [node]);
  return onScrollbar;
}

function LibraryFrame({children}: {children: React.ReactNode}) {
  const classes = useStyles(styles);
  const node = useRef<HTMLDivElement>(null);
  const onScrollbar = usePointerOnAdjacentScrollbar(node);
  return <div ref={node} className={classNames(classes.library, onScrollbar && classes.onScrollbar)}>{children}</div>;
}

export default function AnnualReviewSidebarBanner({phase}: {phase: ReviewLibraryPhase}) {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const { openDialog } = useDialog();
  const config = phases[phase];
  const {Progress} = config;
  function participate(event: React.MouseEvent<HTMLAnchorElement>) {
    if (currentUser) return;
    event.preventDefault();
    openDialog({ name: 'LoginPopup', contents: ({onClose}) => <LoginPopup onClose={onClose} /> });
  }
  return <AnalyticsContext pageSectionContext="AnnualReviewSidebarBanner">
    <aside className={classes.rail} aria-label="The LessWrong Review library">
      <div className={classes.composition}>
        <header className={classes.intro}>
          <h2 className={classes.title}><Link className={classes.titleLink} to={reviewPostPath}>The LessWrong Review</Link></h2>
          <LWTooltip title={config.guidance} placement="bottom" As="div" inlineBlock={false} className={classes.guidance}>
            <SuspenseWrapper name="ReviewLibraryProgress"><Progress /></SuspenseWrapper>
            <Link className={classes.invitation} to={config.href} onClick={participate}>{config.invitation}</Link>
          </LWTooltip>
        </header>
        <LibraryFrame><ReviewLibraryWanderer>
          <OffsetReviewLibrary paintingClassName={classes.painting} stripClassName={classes.paintedStrip} />
        </ReviewLibraryWanderer></LibraryFrame>
      </div>
    </aside>
  </AnalyticsContext>;
}
