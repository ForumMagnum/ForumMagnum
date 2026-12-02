import React, { useEffect, useRef } from 'react';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { isHomeRoute, isRouteWithLeftNavigationColumn } from '@/lib/routeChecks';
import { getReviewPhase, REVIEW_YEAR } from '@/lib/reviewUtils';
import type { ForumTypeString } from '@/lib/instanceSettings';
import { useLocation } from '@/lib/routeUtil';
import { allPostsParams } from '@/lib/collections/posts/helpers';
import { useCurrentUser } from '@/components/common/withUser';
import { useDialog } from '@/components/common/withDialog';
import LoginPopup from '@/components/users/LoginPopup';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import { useWrittenReviewCount } from '@/components/review/ReviewProgressNominations';
import ReviewProgressVoting from '@/components/review/ReviewProgressVoting';
import { SuspenseWrapper } from '@/components/common/SuspenseWrapper';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';
import qs from 'qs';
import { muralWidth, muralHeights, perspectiveStripHeights, type LibraryView } from './reviewLibraryArt';
import { ReviewLibraryFloors } from './ReviewLibraryFloor';
import ReviewLibraryGalleries from './ReviewLibraryGalleries';
import OffsetReviewLibrary from './OffsetReviewLibrary';

const paintingStripHeight = 2048;
const crownEdgeFade = 'linear-gradient(to right, transparent 2%, rgba(0,0,0,.04) 6%, rgba(0,0,0,.25) 13%, rgba(0,0,0,.65) 23%, #000 37%)';
const leftEdgeFade = 'linear-gradient(to right, transparent, rgba(0,0,0,.08) 5%, rgba(0,0,0,.32) 13%, rgba(0,0,0,.72) 23%, #000 36%)';

type LibraryPhase = 'NOMINATIONS' | 'REVIEWS' | 'VOTING';

export function getReviewLibraryPhase(pathname: string, forumType: ForumTypeString): LibraryPhase | null {
  if (forumType !== 'LessWrong' || !isHomeRoute(pathname, forumType) || !isRouteWithLeftNavigationColumn(pathname)) return null;
  const phase = getReviewPhase();
  return phase === 'NOMINATIONS' || phase === 'REVIEWS' || phase === 'VOTING' ? phase : null;
}

const phases = {
  NOMINATIONS: {
    label: 'Nominations Phase.', action: 'Nominate Posts',
    href: `/nominatePosts/${REVIEW_YEAR}?${qs.stringify(allPostsParams(REVIEW_YEAR))}`,
    prompt: 'What posts stick out as important, a year later?',
  },
  REVIEWS: {
    label: 'Discussion Phase.', action: 'Write a review',
    href: `/quickReview/${REVIEW_YEAR}`,
    prompt: 'Revisit a nominated post. What did you try? What changed your mind? Tell the next reader what a year of hindsight revealed.',
  },
  VOTING: {
    label: 'Final Voting Phase.', action: 'Cast your votes',
    href: `/reviewVoting/${REVIEW_YEAR}`,
    prompt: 'Read the reviews and vote for the work that has earned a place in the Best of LessWrong.',
  },
};

const styles = defineStyles('AnnualReviewSidebarBanner', (theme: ThemeType) => ({
  rail: {
    gridArea: 'imageGap', minWidth: 0, alignSelf: 'start', containerType: 'inline-size',
    [theme.breakpoints.down(1200)]: { display: 'none' },
  },
  composition: { maxWidth: 960, marginLeft: 'auto' },
  blockoutLink: { display: 'block', overflow: 'hidden' },
  blockoutImage: {
    display: 'block', position: 'relative', left: '50%', transform: 'translateX(-50%)',
    width: 'min(107cqw, 50.8svh)', maxWidth: 'none', height: 'auto',
  },
  crown: {
    position: 'relative', containerType: 'inline-size',
    maxWidth: 'none',
    '& $library': {
      maxWidth: 'min(960px, calc((100svh - var(--header-height)) * .55))', marginLeft: 'auto',
      containerType: 'inline-size',
    },
    backgroundColor: 'var(--page-background)',
    '& $paintedStrip': { maskImage: crownEdgeFade },
    '& $paintedStrip:first-child': {
      maskImage: `${crownEdgeFade}, radial-gradient(ellipse 50% 24% at 52% 2%, #000 70%, transparent)`,
      maskComposite: 'add',
    },
    '&& $intro': {
      backgroundColor: 'transparent !important',
      position: 'absolute', inset: '0 0 auto', zIndex: 3, textAlign: 'center',
      padding: 'clamp(10px, 2.8cqw, 22px) 5%', colorScheme: 'light', color: '#342f29',
      pointerEvents: 'none', '& a, & $actions > *': { pointerEvents: 'auto' },
      '@container (max-width: 320px)': {
        position: 'relative', colorScheme: 'normal', color: theme.palette.text.primary,
        '& $progress': { color: theme.palette.text.dim },
      },
    },
    '& $title': { fontSize: 'clamp(21px, 6.1cqw, 35px)' },
    '& $prompt': {
      font: 'normal clamp(13px, 3.1cqw, 17px)/1.34 Georgia, serif',
      maxWidth: '43ch', margin: '7px auto 11px', textWrap: 'balance',
    },
    '& $actions': { justifyContent: 'center', gap: '5px clamp(10px, 3.5cqw, 19px)' },
    '& $progress': { color: '#655948' },
  },
  offsetTower: {
    '& $paintedStrip:first-child': { maskImage: leftEdgeFade, maskComposite: 'add' },
    '&& $library': { aspectRatio: '1 / 3' },
    '@container (max-width: 400px)': {
      '&& $intro': { position: 'relative' },
    },
    '@container (min-width: 401px) and (max-width: 600px)': {
      '&& $prompt': { maxWidth: '52cqw' },
    },
  },
  galleries: {
    width: '100%',
    '&& $library': { width: '100%', maxWidth: 'none', margin: 0 },
    '@container (min-width: 321px) and (max-width: 450px)': {
      '& $progress': { maxWidth: '7em', textWrap: 'balance' },
    },
    '@container (min-width: 321px)': {
      '& $intro::before': {
        content: '""', position: 'absolute', inset: '0 0 -6px', zIndex: -1, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 53% 87% at 53% 20%, #faf6eddc 28%, #faf6edcc 54%, #faf6ed5c 78%, transparent)',
      },
    },
  },
  library: {
    position: 'relative', isolation: 'isolate', colorScheme: 'light',
    '&::after': {
      content: '""', position: 'absolute', bottom: 0, width: '100%', height: '8cqw', pointerEvents: 'none',
      background: 'linear-gradient(to bottom, transparent, var(--page-background))',
    },
    '@media (hover: hover)': { '&:hover $painting': { opacity: 1 } },
    '&:has(:focus-visible) $painting': { opacity: 1 },
  },
  painting: {
    position: 'absolute', inset: 0, pointerEvents: 'none',
    opacity: 'var(--review-art-opacity, 1)', transition: 'opacity 260ms ease-out',
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    '& picture, & img': { display: 'block', width: '100%' },
    '& img': { height: 'auto' },
  },
  paintedStrip: {
    maskImage: leftEdgeFade,
    '&:first-child': {
      maskImage: `${leftEdgeFade}, linear-gradient(to bottom, transparent, #000 clamp(36px, 12cqw, 84px))`,
      maskComposite: 'intersect',
    },
  },
  intro: {
    position: 'relative', padding: 'clamp(18px, 4.2cqw, 38px) 5% clamp(16px, 3.8cqw, 32px)',
    color: theme.palette.text.primary,
  },
  title: {
    margin: 0, font: 'normal clamp(25px, 5.8cqw, 43px)/1.1 Georgia, serif', letterSpacing: '-.038em',
  },
  prompt: {
    maxWidth: '39ch', margin: '9px 0 14px', textWrap: 'pretty',
    font: 'normal clamp(15px, 3cqw, 19px)/1.42 Georgia, serif',
    '& strong': { fontWeight: 600 },
  },
  about: {
    color: 'inherit', textDecoration: 'underline', textDecorationThickness: '1px',
    textUnderlineOffset: '3px', textDecorationColor: theme.palette.greyAlpha(.42), whiteSpace: 'nowrap',
    '&:hover, &:focus-visible': { textDecorationColor: 'currentColor' },
  },
  actions: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 19 },
  action: {
    borderRadius: 3, padding: '9px 17px', background: '#304c48', color: '#fffaf1',
    font: '600 15px/1.25 gill-sans-nova, "Gill Sans", "Gill Sans MT", sans-serif',
    '&:hover, &:focus-visible': { color: 'white', background: '#203c37', opacity: 1 },
  },
  progress: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, color: theme.palette.text.dim,
    font: '400 12px/1.1 gill-sans-nova, "Gill Sans", "Gill Sans MT", sans-serif',
  },
  slots: { display: 'flex', gap: 5, padding: '1px 0' },
  slot: {
    position: 'relative', width: 12, height: 15, border: '1px solid currentColor',
    borderRadius: '1px 2px 2px 1px', color: 'light-dark(#8a7759, #bdb090)', transform: 'rotate(-7deg)',
    '&::before': { content: '""', position: 'absolute', left: 2, top: 0, bottom: 0, borderLeft: '1px solid currentColor' },
    '&::after': { content: '""', position: 'absolute', left: 2, right: 0, bottom: 2, borderBottom: '1px solid currentColor' },
  },
  filled: { background: 'light-dark(#537066, #adbaab)', color: 'light-dark(#30483e, #d9e4d7)' },
}), { allowNonThemeColors: true });

function LibraryPainting({view}: {view: LibraryView}) {
  const classes = useStyles(styles);
  const height = muralHeights[view];
  const stripHeight = view === 'elevation' ? height : paintingStripHeight;
  const stripHeights = view === 'perspective' ? perspectiveStripHeights :
    Array.from({length: Math.ceil(height / stripHeight)}, (_, i) => Math.min(stripHeight, height - (i * stripHeight)));
  return <div className={classes.painting} role="img"
    aria-label="A multistorey library. Descend through the Annual Review galleries and the book-lined archives of 2017 through 2006 to the works that inspired Eliezer Yudkowsky.">
    {stripHeights.map((imageHeight, index) => {
      const file = view === 'elevation' ? view : `${view}/${index}`;
      return <picture key={file} className={classes.paintedStrip}>
        <source media="(min-width: 1200px)" srcSet={`/annual-review/2025/${file}.webp`} />
        <img loading={index === 0 ? 'eager' : 'lazy'} decoding="async" alt=""
          src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="
          width={muralWidth} height={imageHeight} />
      </picture>;
    })}
  </div>;
}

const nominationProgressQuery = gql(`
  query ReviewLibraryNominationProgress($selector: ReviewVoteSelector!) {
    reviewVotes(selector: $selector, limit: 2) {
      results { _id }
    }
  }
`);

function ProgressBooks({count, goal, label}: {count: number, goal: number, label: string}) {
  const classes = useStyles(styles);
  return <div className={classes.progress} role="img" aria-label={`${label}, ${Math.min(count, goal)} of ${goal} complete`}>
    <span className={classes.slots} aria-hidden="true">
      {Array.from({length: goal}, (_, index) => <span key={index} className={classNames(classes.slot, index < count && classes.filled)} />)}
    </span>
    <span>{label}</span>
  </div>;
}

function NominationProgress() {
  const currentUser = useCurrentUser();
  const { data } = useQuery(nominationProgressQuery, {
    variables: {selector: {reviewVotesFromUser: {userId: currentUser?._id, year: String(REVIEW_YEAR), positiveOnly: true}}},
    skip: !currentUser,
  });
  return <ProgressBooks count={data?.reviewVotes?.results?.length ?? 0} goal={2} label="Nominate 2 posts" />;
}

function PhaseProgress({phase}: {phase: LibraryPhase}) {
  if (phase === 'VOTING') return <ReviewProgressVoting reviewYear={REVIEW_YEAR} />;
  if (phase === 'NOMINATIONS') return <NominationProgress />;
  return <DiscussionProgress />;
}

function DiscussionProgress() {
  const count = useWrittenReviewCount(REVIEW_YEAR, 10);
  return <ProgressBooks count={count ?? 0} goal={3} label="3 reviews with 10+ karma" />;
}

function usePaintingScrollFade() {
  const painting = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = painting.current;
    if (!node) return;
    let frame = 0;
    let previous = '';
    function update() {
      frame = 0;
      const progress = Math.max(0, Math.min(1, (window.scrollY / window.innerHeight) - 1));
      const opacity = (1 - (.9 * progress)).toFixed(3);
      if (opacity === previous) return;
      node?.style.setProperty('--review-art-opacity', opacity);
      previous = opacity;
    }
    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update);
    }
    update();
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.cancelAnimationFrame(frame);
    };
  }, []);
  return painting;
}

function reviewLibraryView(reviewArt: string | undefined): LibraryView | 'galleries' | 'blockout' | 'offsetTower' {
  switch (reviewArt) {
    case 'blockout': return 'blockout';
    case 'legacy-birdseye': return 'birdseye';
    case 'galleries': return 'galleries';
    case 'elevation': return 'elevation';
    case 'isometric': return 'isometric';
    case 'graphite': return 'perspective';
    default: return 'offsetTower';
  }
}

export default function AnnualReviewSidebarBanner({phase}: {phase: LibraryPhase}) {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const { openDialog } = useDialog();
  const { query } = useLocation();
  const { reviewArt } = query;
  const view = reviewLibraryView(reviewArt);
  const config = phases[phase];
  const painting = usePaintingScrollFade();
  function participate(event: React.MouseEvent<HTMLAnchorElement>) {
    if (currentUser) return;
    event.preventDefault();
    openDialog({ name: 'LoginPopup', contents: ({onClose}) => <LoginPopup onClose={onClose} /> });
  }
  return <AnalyticsContext pageSectionContext="AnnualReviewSidebarBanner">
    <aside className={classes.rail} aria-label="The LessWrong Review library">
      <div className={classNames(classes.composition, {
        [classes.crown]: view === 'perspective' || view === 'galleries' || view === 'offsetTower',
        [classes.galleries]: view === 'galleries' || view === 'offsetTower',
        [classes.offsetTower]: view === 'offsetTower',
      })}>
        <header className={classes.intro}>
          <h2 className={classes.title}>The {REVIEW_YEAR} Annual Review</h2>
          <p className={classes.prompt}><strong>{config.label}</strong> {config.prompt}{' '}
            <a className={classes.about} href="/w/lesswrong-annual-review">Learn More</a>.</p>
          <div className={classes.actions}>
            <a className={classes.action} href={config.href} onClick={participate}>{config.action}</a>
            <SuspenseWrapper name="ReviewLibraryProgress"><PhaseProgress phase={phase} /></SuspenseWrapper>
          </div>
        </header>
        {view === 'blockout' && <a className={classes.blockoutLink} href="/annual-review/2025/study/index.html"
          aria-label="Inspect the ten-floor Review library in 3D">
          <img className={classes.blockoutImage} src="/annual-review/2025/study/tower.webp" width={1024} height={6921}
            alt="A cutaway of the library, from the 2027 scaffold down through ten floors to the 2018 entrance." />
        </a>}
        {view === 'offsetTower' && <div ref={painting} className={classes.library}>
          <div className={classes.painting}>
            <picture className={classes.paintedStrip}>
              <source media="(min-width: 1200px)" type="image/avif" srcSet="/annual-review/2025/offset-tower.avif" />
              <source media="(min-width: 1200px)" srcSet="/annual-review/2025/offset-tower.webp" />
              <img width={724} height={2172} decoding="async"
                src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="
                alt="A watercolor library tower. Follow the winding stair from the scaffolding of 2027 down through the galleries to 2018." />
            </picture>
          </div>
          <OffsetReviewLibrary />
        </div>}
        {view === 'galleries' && <div ref={painting} className={classes.library}><ReviewLibraryGalleries /></div>}
        {view !== 'blockout' && view !== 'galleries' && view !== 'offsetTower' &&
          <div ref={painting} className={classes.library} style={{aspectRatio: `${muralWidth} / ${muralHeights[view]}`}}>
            <LibraryPainting view={view} />
            <ReviewLibraryFloors view={view} />
          </div>}
      </div>
    </aside>
  </AnalyticsContext>;
}
