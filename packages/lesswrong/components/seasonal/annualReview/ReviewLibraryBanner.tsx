import React, { useEffect, useRef, useState } from 'react';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { REVIEW_YEAR, reviewPostPath, type ReviewLibraryPhase } from '@/lib/reviewUtils';
import { allPostsParams } from '@/lib/collections/posts/helpers';
import { useLocation } from '@/lib/routeUtil';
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
import { useIsAboveScreenWidth } from '@/components/hooks/useScreenWidth';
import OffsetReviewLibrary from './OffsetReviewLibrary';

const minimumWidth = 1200;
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
const pageGlow = '0 0 2px var(--page-background), 0 0 6px var(--page-background), 0 0 16px var(--page-background), 0 0 32px var(--page-background)';
const introTop = 'calc(2.1in - 75px)';
const fadeStart = '70vh';
const fadeEnd = '115vh';

const styles = defineStyles('ReviewLibraryBanner', (theme: ThemeType) => ({
  rail: {
    gridArea: 'imageGap', minWidth: 0, alignSelf: 'start', containerType: 'inline-size',
    position: 'relative', backgroundColor: 'var(--page-background)',
    [breakpoints.down(minimumWidth)]: { display: 'none' },
  },
  library: {
    position: 'relative', isolation: 'isolate', colorScheme: 'light',
    '&::before': {
      content: '""', position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none',
      background: `radial-gradient(ellipse 50cqw 120px at 48% calc(${introTop} + 68px), ${paperWash(.78)} 0%, ${paperWash(.66)} 45%, ${paperWash(.34)} 72%, ${paperWash(.1)} 90%, transparent)`,
    },
  },
  scaffoldingFade: {
    '&::before': {
      background: `linear-gradient(to bottom, var(--page-background), ${paperWash(.95)} calc(${introTop} + 35px), ${paperWash(.82)} calc(${introTop} + 110px), ${paperWash(.35)} calc(${introTop} + 165px), transparent calc(${introTop} + 230px))`,
    },
  },
  hoverFade: {
    '&::after': {
      content: '""', position: 'absolute', top: fadeStart, bottom: 0, width: '100%', zIndex: 4, pointerEvents: 'none',
      background: `linear-gradient(to bottom, transparent, var(--page-background) calc(${fadeEnd} - ${fadeStart}))`,
      transition: 'opacity 750ms ease-out',
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    '$rail:hover &::after, &:has(:focus-visible)::after': { opacity: 0 },
  },
  intro: {
    position: 'absolute', inset: `${introTop} 0 auto`, zIndex: 3, padding: 'clamp(14px, 3.6cqw, 30px) 5%',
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
    color: 'inherit', opacity: .9,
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

function getReviewArtVariant(value: string | undefined) {
  switch (value) {
    case '2':
    case 'reading-rooms': return 2;
    case '3':
    case 'watercolor-archive': return 3;
    case '4': return 4;
    case '5': return 5;
    case '6': return 6;
    case '7': return 7;
    case '8': return 8;
    case '9': return 9;
    case '10': return 10;
    case '11': return 11;
    case '18':
    case 'hanging-galleries': return 18;
    default: return 1;
  }
}

/** Enter the full painting from its upper floors. A brief trip off the rail
 * can resume lower down if the visitor was recently in that entry area. */
function useCourtsReveal(enabled: boolean) {
  const rail = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const node = rail.current;
    if (!enabled || !node) {
      setRevealed(false);
      return;
    }
    let pointerY: number | null = null;
    let entryBottom = 0;
    let inTop = false;
    let pointerOpen = false;
    let keyboardOpen = false;
    let lastTopExit = -Infinity;

    const update = (inside: boolean, atTop: boolean) => {
      const now = performance.now();
      if (inTop && !atTop) lastTopExit = now;
      inTop = atTop;
      const open = inside && (atTop || pointerOpen || now - lastTopExit < 10_000);
      if (open !== pointerOpen) {
        pointerOpen = open;
        setRevealed(open || keyboardOpen);
      }
    };

    const events = new AbortController();
    const options = {signal: events.signal};
    const onViewportChange = () => {
      if (pointerY === null) return;
      const {top, bottom} = node.getBoundingClientRect();
      entryBottom = top + (window.innerHeight * 1.1);
      const inside = pointerY >= top && pointerY < bottom;
      update(inside, inside && pointerY < entryBottom);
    };
    function point(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      const entering = pointerY === null;
      pointerY = event.clientY;
      if (entering || event.type === 'pointerenter') {
        onViewportChange();
      } else if ((pointerY < entryBottom) !== inTop) {
        update(true, pointerY < entryBottom);
      }
    }
    function leave() {
      pointerY = null;
      update(false, false);
    }
    node.addEventListener('pointerenter', point, options);
    node.addEventListener('pointermove', point, options);
    node.addEventListener('pointerleave', leave, options);
    node.addEventListener('focusin', event => {
      keyboardOpen = event.target instanceof HTMLElement && event.target.matches(':focus-visible');
      setRevealed(pointerOpen || keyboardOpen);
    }, options);
    node.addEventListener('focusout', event => {
      if (event.relatedTarget instanceof Node && node.contains(event.relatedTarget)) return;
      keyboardOpen = false;
      setRevealed(pointerOpen);
    }, options);
    window.addEventListener('scroll', onViewportChange, {passive: true, ...options});
    window.addEventListener('resize', onViewportChange, options);
    window.addEventListener('blur', leave, options);
    return () => events.abort();
  }, [enabled]);

  return {rail, revealed};
}

export default function ReviewLibraryBanner({phase}: {phase: ReviewLibraryPhase}) {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const { query } = useLocation();
  const variant = getReviewArtVariant(query.reviewArt);
  const { openDialog } = useDialog();
  const wideEnough = useIsAboveScreenWidth(minimumWidth);
  const courts = useCourtsReveal(wideEnough && variant === 7);
  const config = phases[phase];
  const {Progress} = config;
  if (!wideEnough) return null;
  function participate(event: React.MouseEvent<HTMLAnchorElement>) {
    if (currentUser) return;
    event.preventDefault();
    openDialog({ name: 'LoginPopup', contents: ({onClose}) => <LoginPopup onClose={onClose} /> });
  }
  return <AnalyticsContext pageSectionContext="ReviewLibraryBanner">
    <aside ref={courts.rail} className={classes.rail} aria-label="The LessWrong Review library">
      <header className={classes.intro}>
        <h2 className={classes.title}><Link className={classes.titleLink} to={reviewPostPath}>The LessWrong Review</Link></h2>
        <LWTooltip title={config.guidance} placement="bottom" As="div" inlineBlock={false} className={classes.guidance}>
          <SuspenseWrapper name="ReviewLibraryProgress"><Progress /></SuspenseWrapper>
          <Link className={classes.invitation} to={config.href} onClick={participate}>{config.invitation}</Link>
        </LWTooltip>
      </header>
      <div className={classNames(classes.library, variant < 4 && classes.hoverFade, (variant === 9 || variant === 10) && classes.scaffoldingFade)}>
        <OffsetReviewLibrary variant={variant} courtsRevealed={variant === 7 && courts.revealed} sculpturePalette={query.reviewPalette === 'sculptures'} nominationHref={phases.NOMINATIONS.href} onNominate={participate} />
      </div>
    </aside>
  </AnalyticsContext>;
}
