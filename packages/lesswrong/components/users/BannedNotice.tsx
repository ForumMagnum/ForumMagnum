"use client";
import { useForumType } from '@/components/hooks/useForumType';


import React from 'react';
import { siteNameWithArticleSetting } from '../../lib/instanceSettings';
import { Link } from '../../lib/reactRouterWrapper';
import SingleColumnSection from "../common/SingleColumnSection";
import { Typography } from "../common/Typography";

const BannedNotice = () => {
  const { forumType } = useForumType();

  return <SingleColumnSection>
    <div className="w-full bg-panel-default p-8 [&_a]:text-primary-main">
      <Typography variant='body2' gutterBottom>
        Sorry, but we have banned your account. You can still read{' '}
        {siteNameWithArticleSetting.get(forumType)} in logged-out mode, but you will not be able to post or
        comment.
      </Typography>

      {/*
        lw-look-here y'all should get a contact page at /contact or change
        this link to be dynamic based on the forumType
      */}
      <Typography variant='body2'>
        If you believe this is a mistake, please <Link to='/contact'>contact us.</Link>
      </Typography>
    </div>
  </SingleColumnSection>
}

export default BannedNotice


