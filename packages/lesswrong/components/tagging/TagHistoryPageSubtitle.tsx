"use client";

import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { HEADER_SUBTITLE_CLASSES } from '../common/HeaderSubtitle';
import { getAllTagsPath } from '@/lib/pathConstants';

export const TagHistoryPageSubtitle = ({siteName}: {
  siteName: string
}) => {
  return (<span className={HEADER_SUBTITLE_CLASSES}>
    <Link to={getAllTagsPath()}>Wikitags</Link>
  </span>);
}

