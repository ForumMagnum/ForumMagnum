import React, { useState } from 'react';
import classNames from 'classnames';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { useUpdateCurrentUser } from '../hooks/useUpdateCurrentUser';
import { userEmailAddressIsVerified } from '../../lib/collections/users/helpers';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { useCurrentUser } from '../common/withUser';
import withErrorBoundary from '../common/withErrorBoundary';
import { defineStyles, useStyles } from '../hooks/useStyles';

const styles = defineStyles('UsersEmailVerification', (theme: ThemeType) => ({
  root: {
    marginLeft: 8
  },
  verifyEmailButton: {
    marginTop: 8
  }
}));

const UsersEmailVerification = ({ resend = false }: { resend?: boolean }) => {
  const classes = useStyles(styles);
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
      <div className={classNames("type-body2", classes.root)}>
        Your email address is verified.
      </div>
    );
  } else if (emailSent) {
    return (
      <div className={classNames("type-body2", classes.root)}>
        Check your email for a confirmation link.
      </div>
    );
  } else {
    return (
      <div className={classNames("type-body2", classes.root)}>
        <div>You need to verify your email address to enable email notifications.</div>
        <Button color="secondary" variant="outlined"
          className={classes.verifyEmailButton}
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


