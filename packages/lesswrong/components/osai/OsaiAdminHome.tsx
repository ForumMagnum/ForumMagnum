import React from 'react';
import { Link } from '@/lib/reactRouterWrapper';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import SingleColumnSection from '@/components/common/SingleColumnSection';
import { breakpoints } from '@/lib/breakpoints';
import { osaiAdminSections } from './OsaiAdminFrame';

// The /admin landing page on OSAI Defense: the same tools as the menu beside
// it, as cards.

const styles = defineStyles('OsaiAdminHome', (theme: ThemeType) => ({
  root: {
    fontFamily: theme.palette.fonts.sansSerifStack,
    color: theme.palette.text.normal,
  },
  title: {
    fontFamily: theme.palette.fonts.headerStack,
    fontSize: 36,
    fontWeight: 500,
    margin: '8px 0 24px',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 16,
    [breakpoints.down('xs')]: {
      gridTemplateColumns: '1fr',
    },
  },
  card: {
    padding: '16px 8px 8px',
    background: theme.palette.panelBackground.default,
    border: theme.palette.greyBorder('1px', 0.1),
    borderRadius: 12,
  },
  heading: {
    margin: '0 12px 8px',
    fontSize: 13,
    fontWeight: 600,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: theme.palette.text.dim,
  },
  link: {
    display: 'block',
    padding: '8px 12px',
    borderRadius: 8,
    fontSize: 15,
    color: theme.palette.text.normal,
    '&:hover': {
      background: theme.palette.greyAlpha(0.06),
      opacity: 1,
    },
  },
}));

const OsaiAdminHome = () => {
  const classes = useStyles(styles);
  return <SingleColumnSection>
    <div className={classes.root}>
      <h1 className={classes.title}>Admin</h1>
      <div className={classes.grid}>
        {osaiAdminSections.map(section => <div key={section.title} className={classes.card}>
          <h2 className={classes.heading}>{section.title}</h2>
          {section.links.map(link => <Link key={link.to} to={link.to} className={classes.link}>{link.title}</Link>)}
        </div>)}
      </div>
    </div>
  </SingleColumnSection>;
};

export default OsaiAdminHome;
