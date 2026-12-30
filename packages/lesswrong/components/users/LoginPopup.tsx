import React from 'react';
import LWDialog from "../common/LWDialog";
import LoginForm from "./LoginForm";

// Makes its child a link (wrapping it in an <a> tag) which opens a login
// dialog.
const LoginPopup = ({onClose}: {
  onClose?: () => void,
}) => {
  return (
    <LWDialog
      open={true}
      onClose={onClose}
      className="z-login-dialog!"
      // Remove left/right margins so that the login form fits on small phone
      // screens. (It's fixed-width horizontally centered anyways so this is
      // fine.)
      paperClassName="mx-0!"
    >
      <LoginForm autoFocus />
    </LWDialog>
  );
}

export default LoginPopup


