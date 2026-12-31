"use client";

import React from 'react';
import { userEmailAddressIsVerified } from '../../lib/collections/users/helpers';
import { useCurrentUser } from '../common/withUser';
import UsersEmailVerification from "./UsersEmailVerification";

const ResendVerificationEmailPage = () => {
  const currentUser = useCurrentUser();
  if (!currentUser) {
    return <div className="text-center">
      Log in to resend an email-address verification email.
    </div>;
  } else if (userEmailAddressIsVerified(currentUser)) {
    return <div className="text-center">
      Your email address is already verified.
    </div>;
  } else {
    return <div className="text-center">
      <UsersEmailVerification resend />
    </div>;
  }
}

export default ResendVerificationEmailPage


