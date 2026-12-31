"use client";

import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import SingleColumnSection from "../common/SingleColumnSection";
import { Typography } from "../common/Typography";
import { loginErrorCodes, loginWarningCodes, sanitizeLoginReturnTo } from '@/lib/auth/loginNotices';

const LoginNoticeMessage = ({ error, warning, returnTo }: {
  error?: string,
  warning?: string,
  returnTo?: string,
}) => {
  if (warning === loginWarningCodes.conflictingAccounts) {
    return <Typography variant='body2' gutterBottom>
      You're logged in, but we detected multiple accounts associated with this login's email
      address. Please <Link to='/contact'>contact support</Link> so we can sort it out.{' '}
      <Link to={sanitizeLoginReturnTo(returnTo)}>Continue</Link>
    </Typography>;
  }

  if (error === loginErrorCodes.conflictingAccounts) {
    return <Typography variant='body2' gutterBottom>
      Multiple conflicting accounts error: we couldn't log you in because more than one
      account is associated with this login's email address. Please{' '}
      <Link to='/contact'>contact support</Link> so we can sort it out.
    </Typography>;
  }

  return <Typography variant='body2' gutterBottom>
    Sorry, something went wrong while logging you in. You can{' '}
    <Link to='/login'>try again</Link>, and if the problem persists,
    please <Link to='/contact'>contact support</Link>.
  </Typography>;
}

const LoginNotice = ({ error, warning, returnTo }: {
  error?: string,
  warning?: string,
  returnTo?: string,
}) => {
  return <SingleColumnSection>
    <div className="w-full bg-panel-default p-8 [&_a]:text-primary-main">
      <LoginNoticeMessage error={error} warning={warning} returnTo={returnTo} />
    </div>
  </SingleColumnSection>
}

export default LoginNotice;
