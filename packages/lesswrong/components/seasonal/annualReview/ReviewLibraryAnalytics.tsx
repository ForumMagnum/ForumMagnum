import React, { createContext, useContext, useState } from 'react';
import { useCurrentUser } from '@/components/common/withUser';
import { userIsAdmin } from '@/lib/vulcan-users/permissions';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import { SuspenseWrapper } from '@/components/common/SuspenseWrapper';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';

const reviewLibraryAnalyticsQuery = gql(`
  query ReviewLibraryAnalyticsQuery {
    ReviewLibraryAnalytics {
      targets {
        target
        hovers
        clicks
      }
      gamePlayers
      gameSeconds
    }
  }
`);

const styles = defineStyles('ReviewLibraryAnalytics', (theme: ThemeType) => ({
  controls: {
    marginTop: 8, pointerEvents: 'auto', textShadow: 'none',
    font: `12px/1.4 ${theme.palette.fonts.sansSerifStack}`, color: theme.palette.text.dim3,
  },
  toggle: {
    padding: 0, border: 0, background: 'none', cursor: 'pointer', color: 'inherit', font: 'inherit', textDecoration: 'underline',
  },
  badge: {
    position: 'absolute', zIndex: 5, pointerEvents: 'none', whiteSpace: 'nowrap',
    padding: '1px 4px', borderRadius: 3, fontVariantNumeric: 'tabular-nums',
    font: `600 10px/1.3 ${theme.palette.fonts.sansSerifStack}`,
    color: theme.palette.text.primary, background: theme.palette.panelBackground.default,
    boxShadow: `0 1px 3px ${theme.palette.boxShadowColor(.3)}`,
  },
}));

const AnalyticsShownContext = createContext(false);
const SetAnalyticsShownContext = createContext<((shown: boolean) => void) | null>(null);

export function ReviewLibraryAnalyticsProvider({children}: {children: React.ReactNode}) {
  const [shown, setShown] = useState(false);
  return <SetAnalyticsShownContext.Provider value={setShown}>
    <AnalyticsShownContext.Provider value={shown}>{children}</AnalyticsShownContext.Provider>
  </SetAnalyticsShownContext.Provider>;
}

function useReviewLibraryAnalytics() {
  const { data } = useQuery(reviewLibraryAnalyticsQuery, { ssr: false });
  return data?.ReviewLibraryAnalytics;
}

function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function GameSummary() {
  const analytics = useReviewLibraryAnalytics();
  if (!analytics) return null;
  return <div>
    Game: {analytics.gamePlayers} players · {formatDuration(analytics.gameSeconds)} total
    <br />
    Badges: hovers · clicks
  </div>;
}

export function ReviewLibraryAnalyticsControls() {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const shown = useContext(AnalyticsShownContext);
  const setShown = useContext(SetAnalyticsShownContext);
  if (!userIsAdmin(currentUser) || !setShown) return null;
  return <div className={classes.controls}>
    <button type="button" className={classes.toggle} onClick={() => setShown(!shown)}>
      {shown ? 'Hide analytics' : 'Show analytics'}
    </button>
    {shown && <SuspenseWrapper name="ReviewLibraryGameSummary"><GameSummary /></SuspenseWrapper>}
  </div>;
}

interface BadgeProps {
  target: string
  className?: string
  style?: React.CSSProperties
}

function TargetBadge({target, className, style}: BadgeProps) {
  const classes = useStyles(styles);
  const analytics = useReviewLibraryAnalytics();
  const stats = analytics?.targets.find(row => row.target === target);
  return <span className={classNames(classes.badge, className)} style={style} aria-hidden="true">
    {stats?.hovers ?? 0} · {stats?.clicks ?? 0}
  </span>;
}

export function ReviewLibraryAnalyticsBadge(props: BadgeProps) {
  const shown = useContext(AnalyticsShownContext);
  if (!shown) return null;
  return <SuspenseWrapper name="ReviewLibraryAnalyticsBadge"><TargetBadge {...props} /></SuspenseWrapper>;
}
