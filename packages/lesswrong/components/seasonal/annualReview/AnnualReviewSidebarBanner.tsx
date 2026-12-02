import React, { useEffect, useRef, useState } from 'react';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { isHomeRoute, isRouteWithLeftNavigationColumn } from '@/lib/routeChecks';
import { getReviewPhase, REVIEW_YEAR } from '@/lib/reviewUtils';
import type { ForumTypeString } from '@/lib/instanceSettings';
import { allPostsParams } from '@/lib/collections/posts/helpers';
import { useCurrentUser } from '@/components/common/withUser';
import { useDialog } from '@/components/common/withDialog';
import LoginPopup from '@/components/users/LoginPopup';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import { useWrittenReviewCount } from '@/components/review/ReviewProgressNominations';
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

type LibraryPhase = 'NOMINATIONS' | 'REVIEWS' | 'VOTING';

export function getReviewLibraryPhase(pathname: string, forumType: ForumTypeString): LibraryPhase | null {
  if (forumType !== 'LessWrong' || !isHomeRoute(pathname, forumType) || !isRouteWithLeftNavigationColumn(pathname)) return null;
  const phase = getReviewPhase();
  return phase === 'NOMINATIONS' || phase === 'REVIEWS' || phase === 'VOTING' ? phase : null;
}

const phases = {
  NOMINATIONS: {
    invitation: 'Write two nomination reviews',
    guidance: 'Write 2 short reviews about posts you found genuinely useful over the past 1-2 years – as much detail about the usefulness as you can.',
    href: `/nominatePosts/${REVIEW_YEAR}?${qs.stringify(allPostsParams(REVIEW_YEAR))}`,
  },
  REVIEWS: {
    invitation: 'Write three reviews',
    guidance: 'Write 3 reviews of nominated posts that each earn 10+ karma.',
    href: `/quickReview/${REVIEW_YEAR}`,
  },
  VOTING: {
    invitation: `Vote on ${TARGET_REVIEW_VOTING_NUM} posts`,
    guidance: `Vote on at least ${TARGET_REVIEW_VOTING_NUM} of the nominated posts.`,
    href: `/reviewVoting/${REVIEW_YEAR}`,
  },
};

const ink = '#342f29';
const sepia = '#8a7759';
const reviewAnnouncementHref = '/posts/WL7aNjepES5iwioNk/the-2025-lesswrong-annual-review';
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
    position: 'relative', containerType: 'inline-size', width: '100%', marginLeft: 'auto',
    backgroundColor: 'var(--page-background)',
    '--offset-library-edge': leftEdgeFade,
    '& $intro': {
      backgroundColor: 'transparent !important',
      position: 'absolute', inset: '1in 0 auto', zIndex: 3, textAlign: 'center',
      padding: 'clamp(14px, 3.6cqw, 30px) 5%', colorScheme: 'light', color: ink,
      pointerEvents: 'none', '& a, & $guidance': { pointerEvents: 'auto' },
    },
  },
  wanderer: { maskImage: leftEdgeFade },
  library: {
    position: 'relative', isolation: 'isolate', colorScheme: 'light', containerType: 'inline-size',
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
    '&$pointerWithin::after, &:has(:focus-visible)::after': { opacity: 0 },
  },
  pointerWithin: {},
  painting: {
    position: 'absolute', inset: 0, pointerEvents: 'none',
    '& picture, & img': { display: 'block', width: '100%' },
    '& img': { height: 'auto' },
  },
  paintedStrip: { maskImage: leftEdgeFade },
  intro: {
    position: 'relative', padding: 'clamp(18px, 4.2cqw, 38px) 5% clamp(16px, 3.8cqw, 32px)',
    display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center',
    color: theme.palette.text.primary, textShadow: pageGlow,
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
    border: '1px solid currentColor', boxShadow: `inset 0 0 0 2.5px #faf6ed, inset 0 0 0 3.5px rgba(138,119,89,.4), ${pageGlow}`,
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

const reviewVoteProgressQuery = gql(`
  query ReviewLibraryVoteProgress($selector: ReviewVoteSelector!, $limit: Int) {
    reviewVotes(selector: $selector, limit: $limit) {
      results { _id }
    }
  }
`);

function ProgressDiamonds({count, goal}: {count: number, goal: number}) {
  const classes = useStyles(styles);
  return <div className={classes.ornament} role="img" aria-label={`${Math.min(count, goal)} of ${goal} complete`}>
    {Array.from({length: goal}, (_, index) =>
      <span key={index} className={classNames(classes.diamond, index < count && classes.filledDiamond)} />)}
  </div>;
}

function VotingProgress() {
  const currentUser = useCurrentUser();
  const { data } = useQuery(reviewVoteProgressQuery, {
    variables: {
      selector: {reviewVotesFromUser: {userId: currentUser?._id, year: String(REVIEW_YEAR)}},
      limit: TARGET_REVIEW_VOTING_NUM,
    },
    skip: !currentUser,
  });
  return <ProgressDiamonds count={data?.reviewVotes?.results?.length ?? 0} goal={TARGET_REVIEW_VOTING_NUM} />;
}

function NominationProgress() {
  const count = useWrittenReviewCount(REVIEW_YEAR);
  return <ProgressDiamonds count={count ?? 0} goal={2} />;
}

function DiscussionProgress() {
  const count = useWrittenReviewCount(REVIEW_YEAR, 10);
  return <ProgressDiamonds count={count ?? 0} goal={3} />;
}

function PhaseProgress({phase}: {phase: LibraryPhase}) {
  if (phase === 'VOTING') return <VotingProgress />;
  if (phase === 'NOMINATIONS') return <NominationProgress />;
  return <DiscussionProgress />;
}

function usePointerWithin(node: React.RefObject<HTMLDivElement | null>) {
  const [within, setWithin] = useState(false);
  useEffect(() => {
    function track(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || !node.current) return;
      const {left, right, top, bottom} = node.current.getBoundingClientRect();
      setWithin(event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom);
    }
    function leave() {
      setWithin(false);
    }
    document.addEventListener('pointermove', track, {passive: true});
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      document.removeEventListener('pointermove', track);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [node]);
  return within;
}

function LibraryFrame({children}: {children: React.ReactNode}) {
  const classes = useStyles(styles);
  const node = useRef<HTMLDivElement>(null);
  const pointerWithin = usePointerWithin(node);
  return <div ref={node} className={classNames(classes.library, pointerWithin && classes.pointerWithin)}>
    {children}
  </div>;
}

export default function AnnualReviewSidebarBanner({phase}: {phase: LibraryPhase}) {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const { openDialog } = useDialog();
  const config = phases[phase];
  function participate(event: React.MouseEvent<HTMLAnchorElement>) {
    if (currentUser) return;
    event.preventDefault();
    openDialog({ name: 'LoginPopup', contents: ({onClose}) => <LoginPopup onClose={onClose} /> });
  }
  return <AnalyticsContext pageSectionContext="AnnualReviewSidebarBanner">
    <aside className={classes.rail} aria-label="The LessWrong Review library">
      <div className={classes.composition}>
        <header className={classes.intro}>
          <h2 className={classes.title}><a className={classes.titleLink} href={reviewAnnouncementHref}>The LessWrong Review</a></h2>
          <LWTooltip title={config.guidance} placement="bottom" As="div" inlineBlock={false} className={classes.guidance}>
            <SuspenseWrapper name="ReviewLibraryProgress"><PhaseProgress phase={phase} /></SuspenseWrapper>
            <a className={classes.invitation} href={config.href} onClick={participate}>{config.invitation}</a>
          </LWTooltip>
        </header>
        <LibraryFrame><ReviewLibraryWanderer className={classes.wanderer}>
          <OffsetReviewLibrary paintingClassName={classes.painting} stripClassName={classes.paintedStrip} />
        </ReviewLibraryWanderer></LibraryFrame>
      </div>
    </aside>
  </AnalyticsContext>;
}
