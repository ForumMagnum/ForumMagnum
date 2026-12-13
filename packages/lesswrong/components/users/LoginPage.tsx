"use client";
import React, { useEffect } from 'react';
import { useCurrentUser } from '../common/withUser';
import { useNavigate } from '../../lib/routeUtil';
import { defineStyles, useStyles } from '../hooks/useStyles';
import LoginForm from "./LoginForm";
import { sanitizeLoginReturnTo } from '@/lib/auth/loginNotices';

const styles = defineStyles("LoginPage", (theme: ThemeType) => ({
  root: {
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    padding: "32px 0",
  },
}));

const LoginPage = ({ returnTo }: { returnTo?: string }) => {
  const classes = useStyles(styles);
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
    return <div className={classes.root}>
      <LoginForm returnTo={returnTo} />
    </div>;
  }
}

export default LoginPage;
