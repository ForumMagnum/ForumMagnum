"use client";
import React from 'react';
import SingleColumnSection from "./SingleColumnSection";
import { defineStyles, useStyles } from '../hooks/useStyles';
import { StatusCodeSetter } from '../next/StatusCodeSetter';
import { canonicalizePath } from '@/lib/generated/routeManifest';
import PermanentRedirect from './PermanentRedirect';
import { useLocation } from '@/lib/routeUtil';
import { Link } from '../../lib/reactRouterWrapper';
import SectionTitle from './SectionTitle';
import qs from 'qs';

const styles = defineStyles('Error404', (theme: ThemeType) => ({
  root: {
    ...theme.typography.body1,
    padding: "16px 0",
    "& a": {
      color: theme.palette.lwTertiary.main,
    },
  },
}));

const Error404 = () => {
  const classes = useStyles(styles);

  // Before NextJS, we were using react-router, which wasn't case-sensitive by default.
  // To solve the problem of any existing links going to non-canonically-capitalized paths,
  // we have a codegen step that generates a trie which we use to find a matching canonical
  // path (if one exists). Use that on the 404 page, so that if you go to a route that
  // exists but with the wrong capitalization, it will serve a redirect to the corrected
  // page.
  const location = useLocation();
  const { pathname, query, hash } = location;
  const canonicalPathname = canonicalizePath(pathname);
  if (canonicalPathname && canonicalPathname !== location.pathname) {
    const redirectTarget = `${canonicalPathname}${query ? `?${qs.stringify(query)}` : ''}${hash ? `#${hash}` : ''}`;
    return <PermanentRedirect url={redirectTarget}/>
  }

  return (
    <SingleColumnSection className={classes.root}>
      <StatusCodeSetter status={404}/>
      <SectionTitle title="Page not found" />
      <p>We couldn’t find that page. Try <Link to="/search">searching</Link> or return to the <Link to="/">front page</Link>.</p>
    </SingleColumnSection>
  );
};

export default Error404;
