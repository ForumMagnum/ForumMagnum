"use client";

import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { headerSubtitleStyles } from '../common/HeaderSubtitle';
import { getAllTagsPath } from '@/lib/pathConstants';
import { useStyles } from '../hooks/useStyles';
import { useWikiLabels } from '@/components/hooks/useWikiLabels';

export const TagHistoryPageSubtitle = ({siteName}: {
  siteName: string
}) => {
  const classes = useStyles(headerSubtitleStyles);
  const wiki = useWikiLabels();

  return (<span className={classes.subtitle}>
    <Link to={getAllTagsPath()}>{wiki.section}</Link>
  </span>);
}

