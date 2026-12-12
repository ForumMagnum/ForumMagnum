import React from 'react';
import { useForumType } from '@/components/hooks/useForumType';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useCurrentUser } from '@/components/common/withUser';
import { EmailTokenResult } from '@/components/users/EmailTokenResult';
import { breakpoints } from '@/lib/breakpoints';
import { mainSiteUrlSetting, siteThemeSetting, welcomePostPathSetting } from '@/lib/instanceSettings';
import { Link } from '@/lib/reactRouterWrapper';
import { osaiNavy, osaiNavyText } from './osaiColors';
import OpenNetwork from './OpenNetwork';

const styles = defineStyles('EmailVerified', (theme: ThemeType) => ({
  root: {
    maxWidth: 680,
    margin: '0 auto',
    fontFamily: theme.palette.fonts.sansSerifStack,
  },
  hero: {
    position: 'relative',
    overflow: 'hidden',
    padding: '52px 32px 48px',
    borderRadius: 18,
    background: `radial-gradient(30rem 18rem at 100% 0%, rgba(31,95,255,0.5), transparent 70%), ${osaiNavy}`,
    color: osaiNavyText,
    textAlign: 'center',
    [breakpoints.down('xs')]: {
      padding: '36px 20px 32px',
    },
  },
  network: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    // Fades out behind the words.
    maskImage: 'linear-gradient(90deg, #000, rgba(0,0,0,0.08) 28%, rgba(0,0,0,0.08) 72%, #000)',
  },
  content: {
    position: 'relative',
  },
  tick: {
    width: 64,
    height: 64,
    marginBottom: 18,
    borderRadius: '50%',
    background: theme.palette.buttons.alwaysPrimary,
    boxShadow: '0 0 0 10px rgba(143,176,255,0.16)',
    color: theme.palette.text.alwaysWhite,
  },
  title: {
    margin: 0,
    fontFamily: theme.palette.fonts.headerStack,
    fontSize: 46,
    lineHeight: 1.05,
    letterSpacing: '-0.02em',
    fontWeight: 600,
    color: theme.palette.text.alwaysWhite,
  },
  text: {
    margin: '12px 0 24px',
    fontSize: 17,
    lineHeight: 1.5,
  },
  button: {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: 48,
    padding: '0 26px',
    borderRadius: 24,
    background: theme.palette.buttons.alwaysPrimary,
    color: theme.palette.text.alwaysWhite,
    fontSize: 16,
    fontWeight: 700,
    '&:hover': {
      opacity: 0.9,
    },
  },
  next: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 16,
    marginTop: 16,
    [breakpoints.down('xs')]: {
      gridTemplateColumns: '1fr',
      gap: 12,
    },
  },
  card: {
    display: 'block',
    padding: 20,
    border: theme.palette.greyBorder('1px', 0.1),
    borderRadius: 14,
    background: theme.palette.panelBackground.default,
    color: theme.palette.text.normal,
    '&:hover': {
      borderColor: theme.palette.primary.main,
      opacity: 1,
    },
  },
  cardTitle: {
    display: 'block',
    marginBottom: 4,
    fontFamily: theme.palette.fonts.headerStack,
    fontSize: 20,
    lineHeight: 1.2,
    fontWeight: 600,
  },
  cardText: {
    fontSize: 15,
    lineHeight: 1.45,
    color: theme.palette.text.dim,
  },
}));

/**
 * Shown when someone opens the link in their confirmation email. They may be
 * signed out here, because email apps often open links in a different browser.
 */
export const EmailVerified = ({ message }: { message: string }) => {
  const classes = useStyles(styles);
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();
  if (siteThemeSetting.get(forumType) !== 'osai') return <EmailTokenResult message={message} />;

  const mainSiteUrl = mainSiteUrlSetting.get(forumType);
  const introducePath = welcomePostPathSetting.get(forumType) ?? '/';

  return <div className={classes.root}>
    <div className={classes.hero}>
      <OpenNetwork className={classes.network} />
      <div className={classes.content}>
        <svg viewBox="0 0 64 64" aria-hidden="true" className={classes.tick}>
          <path d="M20 33l8.5 8.5L45 25" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1 className={classes.title}>You&apos;re in!</h1>
        <p className={classes.text}>Your email is confirmed. Say hello and tell us what brought you here.</p>
        {currentUser
          ? <Link to={introducePath} className={classes.button}>Introduce yourself</Link>
          : <Link to={`/login?returnTo=${encodeURIComponent(introducePath)}`} className={classes.button}>Log in and introduce yourself</Link>}
      </div>
    </div>
    <div className={classes.next}>
      <Link to="/" className={classes.card}>
        <span className={classes.cardTitle}>Read the latest posts</span>
        <span className={classes.cardText}>See what people are talking about, then add your view.</span>
      </Link>
      {mainSiteUrl && <a href={`${mainSiteUrl}/policy-tracker/`} className={classes.card}>
        <span className={classes.cardTitle}>See the bills we&apos;re tracking</span>
        <span className={classes.cardText}>What Congress and the states are planning for AI.</span>
      </a>}
    </div>
  </div>;
};
