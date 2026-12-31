import React, { useState } from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { useUpdateCurrentUser } from '../hooks/useUpdateCurrentUser';
import { userEmailAddressIsVerified } from '../../lib/collections/users/helpers';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { useCurrentUser } from '../common/withUser';
import withErrorBoundary from '../common/withErrorBoundary';

const UsersEmailVerification = ({ resend = false }: { resend?: boolean }) => {
  const [emailSent, setEmailSent] = useState(false);

  const currentUser = useCurrentUser();
  const updateCurrentUser = useUpdateCurrentUser();

  const sendConfirmationEmail = () => {
    if (!currentUser) return;
    void updateCurrentUser({
      whenConfirmationEmailSent: new Date()
    });
    setEmailSent(true);
  }
  
  if (userEmailAddressIsVerified(currentUser)) {
    return (
      <div className="ml-2 type-body2">
        Your email address is verified.
      </div>
    );
  } else if (emailSent) {
    return (
      <div className="ml-2 type-body2">
        Check your email for a confirmation link.
      </div>
    );
  } else {
    return (
      <div className="ml-2 type-body2">
        <div>You need to verify your email address to enable email notifications.</div>
        <Button color="secondary" variant="outlined"
          className="mt-2"
          onClick={() => sendConfirmationEmail()}
        >
          {resend ? "Resend Confirmation Email"
                  : "Send Confirmation Email"}
        </Button>
      </div>
    );
  }
}


export default registerComponent('UsersEmailVerification', UsersEmailVerification, {
  hocs: [withErrorBoundary],
});


