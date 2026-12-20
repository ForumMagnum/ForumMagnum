"use client";
import React, { useEffect } from 'react';
import { useCurrentUser } from '../common/withUser';
import { useNavigate } from '../../lib/routeUtil';
import CenteredLoginForm from "./CenteredLoginForm";
import { sanitizeLoginReturnTo } from '@/lib/auth/loginNotices';

const LoginPage = ({ returnTo }: { returnTo?: string }) => {
  const currentUser = useCurrentUser();
  const navigate = useNavigate();

  useEffect(() => {
    // If already logged in, redirect to the front page
    if (currentUser) {
      if (returnTo) {
        navigate(sanitizeLoginReturnTo(returnTo));
      } else {
        navigate({pathname: "/"});
      }
    }
  }, [currentUser, navigate, returnTo]);

  if (currentUser) {
    // If already logged in, leave page body blank. You won't see it for more
    // than a flash anyways because a redirect will have been started by
    // `componentWillMount`.
    return <div />;
  } else {
    return <CenteredLoginForm returnTo={returnTo} />;
  }
}

export default LoginPage;
