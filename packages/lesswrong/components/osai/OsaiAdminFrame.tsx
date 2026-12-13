"use client";
import React from 'react';
import classNames from 'classnames';
import { usePathname } from 'next/navigation';
import { Link } from '@/lib/reactRouterWrapper';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useForumType } from '@/components/hooks/useForumType';
import { useCurrentUser } from '@/components/common/withUser';
import { userIsAdminOrMod } from '@/lib/vulcan-users/permissions';
import { lessWrongCommunityContentSetting } from '@/lib/instanceSettings';
import { breakpoints } from '@/lib/breakpoints';

// The admin tools that work on OSAI Defense, in the menu beside every admin
// page (app/admin, app/moderation, app/debug ... layout.tsx). LessWrong keeps
// its own list in components/admin/AdminHome.

interface AdminLink {
  title: string,
  to: string,
}

export const osaiAdminSections: Array<{ title: string, links: AdminLink[] }> = [
  {
    title: "Moderation",
    links: [
      { title: "Review queue", to: "/admin/supermod" },
      { title: "Moderation log", to: "/moderation" },
      { title: "Moderator inbox", to: "/moderatorInbox" },
      { title: "Moderator comments", to: "/moderatorComments" },
      { title: "Alt-account finder", to: "/moderation/altAccounts" },
      { title: "Message templates", to: "/admin/moderationTemplates" },
    ],
  },
  {
    title: "Wiki",
    links: [
      { title: "Wiki dashboard", to: "/w/dashboard" },
      { title: "Merge tags", to: "/admin/tagMerge" },
    ],
  },
  {
    title: "Email",
    links: [
      { title: "Sent email", to: "/debug/emailHistory" },
      { title: "Notification preview", to: "/debug/notificationEmailPreview" },
    ],
  },
  {
    title: "System",
    links: [
      { title: "Server information", to: "/admin/server" },
      { title: "Link previews", to: "/debug/linkPreview" },
      { title: "Database schema check", to: "/admin/debugDatabaseDifferences" },
      { title: "Migrations", to: "/admin/migrations" },
    ],
  },
];

const styles = defineStyles('OsaiAdminFrame', (theme: ThemeType) => ({
  root: {
    display: 'flex',
    alignItems: 'flex-start',
    [breakpoints.down('sm')]: {
      display: 'block',
    },
  },
  menu: {
    position: 'sticky',
    top: 'var(--header-height)',
    flex: '0 0 220px',
    maxHeight: 'calc(100vh - var(--header-height))',
    overflowY: 'auto',
    padding: '24px 12px 24px 20px',
    fontFamily: theme.palette.fonts.sansSerifStack,
    borderRight: theme.palette.greyBorder('1px', 0.1),
    [breakpoints.down('sm')]: {
      position: 'static',
      maxHeight: 'none',
      display: 'flex',
      gap: 4,
      overflowX: 'auto',
      padding: '8px 8px 4px',
      borderRight: 'none',
      borderBottom: theme.palette.greyBorder('1px', 0.1),
    },
  },
  home: {
    display: 'block',
    marginBottom: 16,
    padding: '6px 10px',
    fontFamily: theme.palette.fonts.headerStack,
    fontSize: 22,
    color: theme.palette.text.normal,
    [breakpoints.down('sm')]: {
      display: 'none',
    },
  },
  section: {
    marginBottom: 16,
    [breakpoints.down('sm')]: {
      display: 'contents',
    },
  },
  heading: {
    margin: '0 0 4px',
    padding: '0 10px',
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: theme.palette.text.dim,
    [breakpoints.down('sm')]: {
      display: 'none',
    },
  },
  link: {
    display: 'block',
    padding: '6px 10px',
    borderRadius: 6,
    fontSize: 14,
    whiteSpace: 'nowrap',
    color: theme.palette.text.normal,
    '&:hover': {
      background: theme.palette.greyAlpha(0.06),
      opacity: 1,
    },
  },
  active: {
    background: theme.palette.greyAlpha(0.1),
    fontWeight: 600,
  },
  // A column, so full-screen tools such as the moderator inbox can fill it
  page: {
    flex: '1 1 auto',
    minWidth: 0,
    minHeight: 'calc(100vh - var(--header-height))',
    display: 'flex',
    flexDirection: 'column',
  },
}));

const OsaiAdminFrame = ({ children }: { children: React.ReactNode }) => {
  const classes = useStyles(styles);
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();
  const pathname = usePathname();

  if (lessWrongCommunityContentSetting.get(forumType) || !userIsAdminOrMod(currentUser)) {
    return <>{children}</>;
  }

  return <div className={classes.root}>
    <nav className={classes.menu} aria-label="Admin">
      <Link to="/admin" className={classes.home}>Admin</Link>
      {osaiAdminSections.map(section => <div key={section.title} className={classes.section}>
        <h2 className={classes.heading}>{section.title}</h2>
        {section.links.map(link => <Link
          key={link.to}
          to={link.to}
          className={classNames(classes.link, pathname === link.to && classes.active)}
        >{link.title}</Link>)}
      </div>)}
    </nav>
    <div className={classes.page}>{children}</div>
  </div>;
};

export default OsaiAdminFrame;
