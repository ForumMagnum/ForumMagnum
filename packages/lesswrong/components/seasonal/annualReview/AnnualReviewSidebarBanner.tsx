import React from 'react';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { isHomeRoute, isRouteWithLeftNavigationColumn } from '@/lib/routeChecks';
import { getNominationPhaseEndDisplay, getReviewPhase, getReviewPhaseEndDisplay, getVotingPhaseEndDisplay, REVIEW_YEAR } from '@/lib/reviewUtils';
import type { ForumTypeString } from '@/lib/instanceSettings';
import { useLocation } from '@/lib/routeUtil';
import { allPostsParams } from '@/lib/collections/posts/helpers';
import { useCurrentUser } from '@/components/common/withUser';
import { useDialog } from '@/components/common/withDialog';
import LoginPopup from '@/components/users/LoginPopup';
import { useWrittenReviewCount } from '@/components/review/ReviewProgressNominations';
import ReviewProgressVoting from '@/components/review/ReviewProgressVoting';
import { SuspenseWrapper } from '@/components/common/SuspenseWrapper';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';
import qs from 'qs';
import { muralWidth, muralHeights, type LibraryView } from './reviewLibraryArt';
import { ReviewLibraryFloors } from './ReviewLibraryFloor';

type LibraryPhase = 'NOMINATIONS' | 'REVIEWS' | 'VOTING';

export function getReviewLibraryPhase(pathname: string, forumType: ForumTypeString): LibraryPhase | null {
  if (forumType !== 'LessWrong' || !isHomeRoute(pathname, forumType) || !isRouteWithLeftNavigationColumn(pathname)) return null;
  const phase = getReviewPhase();
  return phase === 'NOMINATIONS' || phase === 'REVIEWS' || phase === 'VOTING' ? phase : null;
}

const phases = {
  NOMINATIONS: {
    label: 'Nominations', end: getNominationPhaseEndDisplay, action: 'Nominate a post',
    href: `/nominatePosts/${REVIEW_YEAR}?${qs.stringify(allPostsParams(REVIEW_YEAR))}`,
    title: 'What stayed with you?',
    prompt: 'Think back to what you read in 2025. Nominate two posts that still shape how you think or act, and tell us why.',
  },
  REVIEWS: {
    label: 'Discussion', end: getReviewPhaseEndDisplay, action: 'Write a review',
    href: `/quickReview/${REVIEW_YEAR}`,
    title: 'What held up?',
    prompt: 'Revisit a nominated post. What did you try? What changed your mind? Tell the next reader what a year of hindsight revealed.',
  },
  VOTING: {
    label: 'Final voting', end: getVotingPhaseEndDisplay, action: 'Cast your votes',
    href: `/reviewVoting/${REVIEW_YEAR}`,
    title: 'What belongs on the shelves?',
    prompt: 'Read the reviews and vote for the work that has earned a place in the Best of LessWrong.',
  },
};

const styles = defineStyles('AnnualReviewSidebarBanner', (theme: ThemeType) => ({
  rail: {
    gridArea: 'imageGap', minWidth: 0, alignSelf: 'start', containerType: 'inline-size',
    [theme.breakpoints.down(1200)]: { display: 'none' },
  },
  library: {
    position: 'relative', maxWidth: 960, marginLeft: 'auto', color: '#302c26', colorScheme: 'light',
    fontFamily: theme.typography.fontFamily, isolation: 'isolate',
    '&::after': {
      content: '""', position: 'absolute', bottom: 0, width: '100%', height: '8cqw', pointerEvents: 'none',
      background: 'linear-gradient(to bottom, transparent, var(--page-background))',
    },
    '@container (max-width: 420px)': {
      '& $intro': { top: '2cqw', left: '3%', width: '60%', padding: 0 },
      '& $title': { fontSize: 'clamp(20px, 6cqw, 25px)', margin: '4px 0' },
      '& $prompt': { fontSize: 'clamp(12px, 3.6cqw, 14px)', lineHeight: 1.24 },
      '& $progress': { margin: '5px 0' },
      '& $actions': { alignItems: 'flex-start', flexDirection: 'column', gap: 3 },
      '& $about': { fontSize: 12 },
    },
  },
  painting: {
    position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', pointerEvents: 'none',
    maskImage: 'linear-gradient(to right, transparent, rgba(0,0,0,.08) 5%, rgba(0,0,0,.32) 13%, rgba(0,0,0,.72) 23%, #000 36%)',
  },
  intro: {
    position: 'absolute', zIndex: 4, left: '3.5%', top: '4cqw', width: '54%', maxWidth: 340,
    padding: '3px 0 8px', pointerEvents: 'none',
    '& a, & button': { pointerEvents: 'auto' },
  },
  phase: {
    fontSize: 'clamp(10px, 2.2cqw, 12px)', lineHeight: 1.35, fontWeight: 650, color: '#67523d',
    textTransform: 'uppercase', letterSpacing: '.105em',
  },
  title: {
    font: 'normal clamp(28px, 6.4cqw, 46px)/1.06 Georgia, serif', letterSpacing: '-.045em',
    margin: '8px 0', color: '#292b27',
  },
  prompt: { font: 'normal clamp(14px, 2.9cqw, 19px)/1.35 Georgia, serif', margin: 0, textWrap: 'pretty' },
  progress: {
    display: 'flex', alignItems: 'center', gap: 9, margin: '10px 0', minHeight: 16,
    fontSize: 'clamp(11px, 2.3cqw, 13px)', color: '#4b473d', fontWeight: 500,
  },
  slots: { display: 'inline-flex', gap: 5, alignItems: 'center' },
  slot: { width: 9, height: 12, border: '1px solid #836e48', borderRadius: '1px 3px 2px 1px', boxShadow: 'inset 2px 0 #e0d5bc' },
  filled: { background: '#bf883b', borderColor: '#654b2c', boxShadow: 'inset 2px 0 #e3bb68' },
  actions: { display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' },
  action: {
    padding: '7px 13px', background: '#304c48', color: 'white', borderRadius: 3, fontSize: 14, fontWeight: 600, lineHeight: 1.35,
    '&:hover, &:focus-visible': { background: '#203c37', opacity: 1, color: 'white' },
  },
  about: { font: 'italic 13px/1.3 Georgia, serif', color: '#514b42', textDecoration: 'underline', textUnderlineOffset: 3 },
}), { allowNonThemeColors: true });

function WritingProgress({phase}: {phase: 'NOMINATIONS' | 'REVIEWS'}) {
  const classes = useStyles(styles);
  const discussion = phase === 'REVIEWS';
  const goal = discussion ? 3 : 2;
  const count = useWrittenReviewCount(REVIEW_YEAR, discussion ? 10 : undefined);
  const label = discussion ? 'reviews with 10+ karma' : 'short reviews';
  return <div className={classes.progress} role="img" aria-label={`${count ?? 0} of ${goal} ${label}`}>
    <span className={classes.slots} aria-hidden="true">
      {Array.from({length: goal}, (_, i) => <span key={i} className={classNames(classes.slot, i < (count ?? 0) && classes.filled)} />)}
    </span>
    <span>{goal} {label}</span>
  </div>;
}

export default function AnnualReviewSidebarBanner({phase}: {phase: LibraryPhase}) {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const { openDialog } = useDialog();
  const { query } = useLocation();
  const view: LibraryView = query.reviewArt === 'elevation' || query.reviewArt === 'isometric' ? query.reviewArt : 'birdseye';
  const config = phases[phase];
  function participate(event: React.MouseEvent<HTMLAnchorElement>) {
    if (currentUser) return;
    event.preventDefault();
    openDialog({ name: 'LoginPopup', contents: ({onClose}) => <LoginPopup onClose={onClose} /> });
  }
  return <AnalyticsContext pageSectionContext="AnnualReviewSidebarBanner">
    <aside className={classes.rail} aria-label="The LessWrong Review library">
      <div className={classes.library} style={{aspectRatio: `${muralWidth} / ${muralHeights[view]}`}}>
        <picture>
          <source media="(min-width: 1200px)" srcSet={`/annual-review/2025/${view}.webp`} />
          <img className={classes.painting} src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="
            width={muralWidth} height={muralHeights[view]}
            alt="A library carved into descending terraces. The Annual Review galleries lead to a quieter archive of essays from 2017 through 2006, then to a reading room for Eliezer Yudkowsky’s early influences." />
        </picture>
        <div className={classes.intro}>
          <div className={classes.phase}>{config.label} · Through {config.end(REVIEW_YEAR).format('MMM D')}</div>
          <h2 className={classes.title}>{config.title}</h2>
          <p className={classes.prompt}>{config.prompt}</p>
          <SuspenseWrapper name="ReviewLibraryProgress">
            {phase === 'VOTING' ? <div className={classes.progress}><ReviewProgressVoting reviewYear={REVIEW_YEAR} /></div> : <WritingProgress phase={phase} />}
          </SuspenseWrapper>
          <div className={classes.actions}>
            <a className={classes.action} href={config.href} onClick={participate}>{config.action}</a>
            <a className={classes.about} href="/w/lesswrong-annual-review">About the Review</a>
          </div>
        </div>
        <ReviewLibraryFloors view={view} />
      </div>
    </aside>
  </AnalyticsContext>;
}
