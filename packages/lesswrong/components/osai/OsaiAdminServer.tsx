"use client";
import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useRefreshDbSettings } from '@/components/hooks/useRefreshDbSettings';
import { useCurrentUser } from '@/components/common/withUser';
import { userIsAdmin } from '@/lib/vulcan-users/permissions';
import SingleColumnSection from '@/components/common/SingleColumnSection';
import AdminMetadata from '@/components/admin/AdminMetadata';
import Error404 from '@/components/common/Error404';

const styles = defineStyles('OsaiAdminServer', (theme: ThemeType) => ({
  root: {
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: 14,
    color: theme.palette.text.normal,
    '& ul': {
      paddingLeft: 20,
      overflowWrap: 'anywhere',
    },
  },
  title: {
    fontFamily: theme.palette.fonts.headerStack,
    fontSize: 32,
    fontWeight: 500,
    margin: '8px 0 16px',
  },
  button: {
    font: 'inherit',
    padding: '8px 14px',
    borderRadius: 6,
    border: theme.palette.greyBorder('1px', 0.2),
    background: 'none',
    color: theme.palette.text.normal,
    cursor: 'pointer',
  },
}));

/** Server facts and the settings refresh, moved off the admin home page. */
const OsaiAdminServer = () => {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const { refreshDbSettings, isRefreshingDbSettings } = useRefreshDbSettings();
  if (!userIsAdmin(currentUser)) return <Error404 />;

  return <SingleColumnSection>
    <div className={classes.root}>
      <h1 className={classes.title}>Server information</h1>
      <AdminMetadata />
      <button type="button" className={classes.button} onClick={refreshDbSettings} disabled={isRefreshingDbSettings}>
        {isRefreshingDbSettings ? "Refreshing database settings…" : "Refresh database settings"}
      </button>
    </div>
  </SingleColumnSection>;
};

export default OsaiAdminServer;
