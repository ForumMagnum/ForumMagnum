import React from 'react';
import { defineStyles, useStyles } from '../hooks/useStyles';
import LoginForm from "./LoginForm";

const styles = defineStyles("CenteredLoginForm", (theme: ThemeType) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    minHeight: `calc(100vh - var(--header-height) - ${theme.spacing.mainLayoutPaddingTop * 2}px)`,
    textAlign: "center",
  },
  form: {
    textAlign: "left",
  },
}));

const CenteredLoginForm = ({ message, returnTo }: {
  message?: React.ReactNode,
  returnTo?: string,
}) => {
  const classes = useStyles(styles);
  return <div className={classes.root}>
    {message}
    <div className={classes.form}>
      <LoginForm returnTo={returnTo} />
    </div>
  </div>;
}

export default CenteredLoginForm;
