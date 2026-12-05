import React, { useEffect, useRef, useState } from 'react';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { REVIEW_YEAR, reviewPostPath, type ReviewLibraryPhase } from '@/lib/reviewUtils';
import { Link } from '@/lib/reactRouterWrapper';
import { useCurrentUser } from '@/components/common/withUser';
import { useDialog } from '@/components/common/withDialog';
import LoginPopup from '@/components/users/LoginPopup';
import { HIGHLIGHTED_REVIEW_MIN_KARMA, TARGET_NOMINATION_REVIEWS_NUM, TARGET_REVIEW_VOTING_NUM, TARGET_REVIEWS_NUM } from '@/lib/collections/reviewVotes/constants';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import { SuspenseWrapper } from '@/components/common/SuspenseWrapper';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';
import LWTooltip from '@/components/common/LWTooltip';
import { breakpoints } from '@/lib/breakpoints';
import { useIsAboveScreenWidth } from '@/components/hooks/useScreenWidth';
import ReviewLibraryPainting, { REVIEW_LIBRARY_MIN_WIDTH, locateCourtFloor, markHoveredCourtFloor } from './ReviewLibraryPainting';
import { ReviewLibraryGameProvider, useLibraryGameOpen } from './ReviewLibraryExplore';
import { ReviewLibraryPortal, useLingeringPortal } from './ReviewLibraryPortal';

const writtenReviewCountQuery = gql(`
  query reviewLibraryWrittenReviewCountQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        _id
      }
      totalCount
    }
  }
`);

const reviewVoteCountQuery = gql(`
  query reviewLibraryReviewVoteCountQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {
    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        _id
      }
      totalCount
    }
  }
`);

const phases = {
  NOMINATIONS: {
    invitation: `Write ${TARGET_NOMINATION_REVIEWS_NUM} nomination reviews`,
    guidance: `Write ${TARGET_NOMINATION_REVIEWS_NUM} short reviews about posts you found genuinely useful over the past 1-2 years – as much detail about the usefulness as you can.`,
    href: `/nominatePosts/${REVIEW_YEAR}`,
    Progress: NominationProgress,
  },
  REVIEWS: {
    invitation: `Write ${TARGET_REVIEWS_NUM} reviews`,
    guidance: `Write ${TARGET_REVIEWS_NUM} reviews of nominated posts that each earn ${HIGHLIGHTED_REVIEW_MIN_KARMA}+ karma.`,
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

function paperWash(opacity: number) {
  return `color-mix(in srgb, var(--page-background) ${opacity * 100}%, transparent)`;
}
const pageGlow = '0 0 2px var(--page-background), 0 0 6px var(--page-background), 0 0 16px var(--page-background), 0 0 32px var(--page-background)';
const introTop = 'calc(2.1in - 75px)';

const styles = defineStyles('ReviewLibraryBanner', (theme: ThemeType) => ({
  rail: {
    gridArea: 'imageGap', minWidth: 0, alignSelf: 'start', containerType: 'inline-size',
    position: 'relative', backgroundColor: 'var(--page-background)',
    [breakpoints.down(REVIEW_LIBRARY_MIN_WIDTH)]: { display: 'none' },
  },
  library: {
    position: 'relative', isolation: 'isolate', colorScheme: 'light',
    '&::before': {
      content: '""', position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none',
      background: `radial-gradient(ellipse 50cqw 120px at 48% calc(${introTop} + 68px), ${paperWash(.78)} 0%, ${paperWash(.66)} 45%, ${paperWash(.34)} 72%, ${paperWash(.1)} 90%, transparent)`,
    },
  },
  intro: {
    position: 'absolute', inset: `${introTop} 0 auto`, zIndex: 3, padding: 'clamp(14px, 3.6cqw, 30px) 5%',
    display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center',
    color: theme.palette.text.primary, textShadow: pageGlow,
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
    color: theme.palette.review.winner,
    '&::before, &::after': { content: '""', flex: 1, height: 1, background: 'currentColor', opacity: .55 },
    '&::before': { maskImage: `linear-gradient(to right, transparent, ${theme.palette.text.alwaysBlack})` },
    '&::after': { maskImage: `linear-gradient(to left, transparent, ${theme.palette.text.alwaysBlack})` },
  },
  diamond: {
    width: 15, height: 15, flex: 'none', transform: 'rotate(45deg)',
    border: '1px solid currentColor', boxShadow: `inset 0 0 0 2.5px var(--page-background), inset 0 0 0 3.5px color-mix(in srgb, ${theme.palette.review.winner} 40%, transparent), ${pageGlow}`,
    transition: 'background-color 300ms ease-out',
  },
  filledDiamond: {
    color: theme.palette.primary.dark, background: theme.palette.primary.main,
    boxShadow: `inset 0 0 0 2.5px ${theme.palette.primary.main}, inset 0 0 0 3.5px color-mix(in srgb, ${theme.palette.background.default} 45%, transparent), ${pageGlow}`,
  },
  invitation: {
    ...theme.typography.postStyle,
    fontStyle: 'italic', fontSize: 'clamp(14px, 3.1cqw, 16px)', lineHeight: 1.3,
    color: 'inherit', opacity: .9,
    textDecoration: 'none',
    '&:hover, &:focus-visible': { opacity: 1 },
  },
}));

function ProgressDiamonds({count, goal}: {count: number, goal: number}) {
  const classes = useStyles(styles);
  return <div className={classes.ornament} role="img" aria-label={`${Math.min(count, goal)} of ${goal} complete`}>
    {Array.from({length: goal}, (_, index) =>
      <span key={index} className={classNames(classes.diamond, index < count && classes.filledDiamond)} />)}
  </div>;
}

function WrittenReviewProgress({goal, minimumKarma}: {goal: number, minimumKarma?: number}) {
  const currentUser = useCurrentUser();
  const { data } = useQuery(writtenReviewCountQuery, {
    variables: {
      selector: { reviews: { userId: currentUser?._id, reviewYear: REVIEW_YEAR, minimumKarma } },
      limit: 1,
      enableTotal: true,
    },
    skip: !currentUser,
  });
  return <ProgressDiamonds count={data?.comments?.totalCount ?? 0} goal={goal} />;
}

function NominationProgress() {
  return <WrittenReviewProgress goal={TARGET_NOMINATION_REVIEWS_NUM} />;
}

function DiscussionProgress() {
  return <WrittenReviewProgress goal={TARGET_REVIEWS_NUM} minimumKarma={HIGHLIGHTED_REVIEW_MIN_KARMA} />;
}

function VotingProgress() {
  const currentUser = useCurrentUser();
  const { data } = useQuery(reviewVoteCountQuery, {
    variables: {
      selector: { reviewVotesFromUser: { userId: currentUser?._id, year: REVIEW_YEAR.toString() } },
      limit: 1,
      enableTotal: true,
    },
    skip: !currentUser,
  });
  return <ProgressDiamonds count={data?.reviewVotes?.totalCount ?? 0} goal={TARGET_REVIEW_VOTING_NUM} />;
}

const REVEAL_GRACE_MS = 10_000;
const restingArtworkTop = [
  {x: .075, y: .42},
  {x: .10, y: .35},
  {x: .18, y: .31},
  {x: .35, y: .25},
  {x: .50, y: .15},
  {x: .70, y: .11},
  {x: 1, y: .11},
];

function isOverRestingArtwork(pointer: PointerEvent, bounds: DOMRect) {
  const x = (pointer.clientX - bounds.left) / bounds.width;
  const y = (pointer.clientY - bounds.top) / bounds.height;
  if (x < restingArtworkTop[0].x || x >= 1 || y >= 1) return false;
  const rightIndex = restingArtworkTop.findIndex(point => point.x > x);
  if (rightIndex < 1) return false;
  const left = restingArtworkTop[rightIndex - 1];
  const right = restingArtworkTop[rightIndex];
  const top = left.y + ((right.y - left.y) * (x - left.x) / (right.x - left.x));
  return y >= top;
}

/** Enter the full painting from anywhere on the resting artwork.
 * On touchscreens, a tap there enters and a tap elsewhere leaves.
 * After the visitor leaves, the lower floors fade out but are `retained` in the layout for a grace
 * period, during which returning anywhere on the rail reveals them again.
 * The painting stays open while `held`, and the grace period follows it. */
function useCourtsReveal(held: boolean) {
  const rail = useRef<HTMLElement>(null);
  const hold = useRef<((held: boolean) => void) | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [retained, setRetained] = useState(false);
  const [visited, setVisited] = useState(false);

  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const restingPainting = node.querySelector('[data-court-resting-painting]');
    if (!restingPainting) throw new Error('The Review library is missing its resting artwork.');
    let pointer: PointerEvent | null = null;
    let artworkBounds: DOMRect | null = null;
    let artworkHovered = false;
    let pointerOpen = false;
    let keyboardOpen = false;
    let heldOpen = false;
    let movedPointer = false;
    let wasRevealed = false;
    let hiddenAt = -Infinity;
    let releaseTimeout: number | undefined;

    const syncRevealed = () => {
      const open = pointerOpen || keyboardOpen || heldOpen;
      if (open === wasRevealed) return;
      wasRevealed = open;
      window.clearTimeout(releaseTimeout);
      setRevealed(open);
      if (open) {
        setRetained(true);
      } else {
        hiddenAt = performance.now();
        releaseTimeout = window.setTimeout(() => setRetained(false), REVEAL_GRACE_MS);
      }
    };
    const update = (inside: boolean) => {
      const overArtwork = inside && artworkBounds !== null && pointer !== null && isOverRestingArtwork(pointer, artworkBounds);
      if (artworkHovered !== overArtwork) {
        node.toggleAttribute('data-court-art-hover', overArtwork);
        artworkHovered = overArtwork;
      }
      markHoveredCourtFloor(node, inside && pointer ? locateCourtFloor(node, pointer.clientX, pointer.clientY) : null);
      pointerOpen = inside && (overArtwork || pointerOpen || performance.now() - hiddenAt < REVEAL_GRACE_MS);
      syncRevealed();
    };
    hold.current = (nowHeld: boolean) => {
      heldOpen = nowHeld;
      syncRevealed();
    };

    const events = new AbortController();
    const options = {signal: events.signal};
    const onViewportChange = () => {
      if (!pointer) return;
      const {top, right, bottom, left} = node.getBoundingClientRect();
      artworkBounds = restingPainting.getBoundingClientRect();
      update(pointer.clientY >= top && pointer.clientY < bottom && pointer.clientX >= left && pointer.clientX < right);
    };
    function point(event: PointerEvent) {
      const touch = event.pointerType === 'touch';
      if (touch !== (event.type === 'pointerdown')) return;
      if ((touch || event.type === 'pointermove') && !movedPointer) {
        movedPointer = true;
        setVisited(true);
      }
      const entering = pointer === null;
      pointer = event;
      if (entering || event.type !== 'pointermove') {
        onViewportChange();
      } else {
        update(true);
      }
    }
    function leave() {
      pointer = null;
      update(false);
    }
    node.addEventListener('pointerenter', point, options);
    node.addEventListener('pointermove', point, options);
    node.addEventListener('pointerdown', point, options);
    node.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch') leave();
    }, options);
    document.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch' && !(event.target instanceof Node && node.contains(event.target))) leave();
    }, options);
    node.addEventListener('focusin', event => {
      keyboardOpen = event.target instanceof HTMLElement && event.target.matches(':focus-visible');
      if (keyboardOpen) setVisited(true);
      syncRevealed();
    }, options);
    node.addEventListener('focusout', event => {
      if (event.relatedTarget instanceof Node && node.contains(event.relatedTarget)) return;
      if (!event.relatedTarget && !document.hasFocus()) return;
      keyboardOpen = false;
      syncRevealed();
    }, options);
    window.addEventListener('scroll', onViewportChange, {passive: true, ...options});
    window.addEventListener('resize', onViewportChange, options);
    return () => {
      events.abort();
      window.clearTimeout(releaseTimeout);
      markHoveredCourtFloor(node, null);
      node.removeAttribute('data-court-art-hover');
      hold.current = null;
    };
  }, []);

  useEffect(() => {
    hold.current?.(held);
  }, [held]);

  return {rail, revealed, retained, visited};
}

function ReviewLibraryRail({phase}: {phase: ReviewLibraryPhase}) {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const { openDialog } = useDialog();
  const gameOpen = useLibraryGameOpen();
  const courts = useCourtsReveal(gameOpen);
  const portal = useLingeringPortal(courts.rail, gameOpen);
  const config = phases[phase];
  const {Progress} = config;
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
      <div className={classes.library}>
        <ReviewLibraryPainting revealed={courts.revealed} retained={courts.retained} showFoundations={courts.visited}
          participation={{href: config.href, label: config.invitation, onClick: participate}} />
      </div>
      {portal && <ReviewLibraryPortal site={portal} />}
    </aside>
  </AnalyticsContext>;
}

export default function ReviewLibraryBanner({phase}: {phase: ReviewLibraryPhase}) {
  const wideEnough = useIsAboveScreenWidth(REVIEW_LIBRARY_MIN_WIDTH);
  if (!wideEnough) return null;
  return <ReviewLibraryGameProvider>
    <ReviewLibraryRail phase={phase} />
  </ReviewLibraryGameProvider>;
}
