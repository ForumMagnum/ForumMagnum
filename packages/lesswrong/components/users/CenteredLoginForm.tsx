import React from 'react';
import LoginForm from "./LoginForm";

const CenteredLoginForm = ({ message, returnTo }: {
  message?: React.ReactNode,
  returnTo?: string,
}) => {
  return <div className="flex min-h-[calc(100vh_-_var(--header-height)_-_100px)] flex-col items-center justify-center text-center">
    {message}
    <div className="text-left">
      <LoginForm returnTo={returnTo} />
    </div>
  </div>;
}

export default CenteredLoginForm;
