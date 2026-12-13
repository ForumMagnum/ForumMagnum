import { useForumType } from '@/components/hooks/useForumType';
import React, { useCallback, useRef, useState } from 'react';
import { reCaptchaSiteKey } from '../../lib/instanceSettings';
import { useMutation } from "@apollo/client/react";
import { gql } from '@/lib/generated/gql-codegen';
import { useMessages } from '../common/withMessages';
import { getUserABTestKey } from '../../lib/abTestImpl';
import { useClientId } from '../hooks/useClientId.ts';
import { useLocation } from '../../lib/routeUtil';
import ContentStyles from "../common/ContentStyles";
import ReCaptcha from "../common/ReCaptcha";
import SignupSubscribeToCurated from "./SignupSubscribeToCurated";
import DeferRender from '../common/DeferRender';
import { ErrorLike } from '@apollo/client';
import { defineStyles, useStyles } from '../hooks/useStyles.tsx';
import { sanitizeLoginReturnTo } from '@/lib/auth/loginNotices';

const styles = defineStyles('LoginForm', (theme: ThemeType) => ({
  root: {
    wordBreak: "normal",
    padding: 16,
    marginTop: 0,
    marginBottom: 0,
    width: 320,
    maxWidth: "calc(100vw - 32px)",
    boxSizing: "border-box",
    backgroundColor: theme.palette.panelBackground.default,
    borderRadius: theme.borderRadius.default,
    "& :focus-visible": {
      outline: `2px solid ${theme.palette.primary.main}`,
      outlineOffset: 2,
    },
  }, 
  input: {
    font: 'inherit',
    color: 'inherit',
    display: 'block',
    fontSize: 16,
    boxSizing: "border-box",
    minHeight: 40,
    borderRadius: 4,
    border: theme.palette.border.slightlyIntense2,
    marginBottom: 8,
    padding: 8,
    backgroundColor: theme.palette.panelBackground.darken03,
    width: '100%'
  },
  submit: {
    font: 'inherit',
    color: theme.palette.buttons.primaryDarkText,
    background: theme.palette.primary.dark,
    border: "none",
    borderRadius: 4,
    display: 'block',
    width: '100%',
    height: 40,
    marginTop: 16,
    cursor: 'pointer',
    fontSize: 16,
    fontWeight: 600,
  }, 
  error: {
    padding: 8,
    color: theme.palette.error.main 
  },
  options: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: 14,
    marginTop: 8,
  },
  oAuthBlock: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 8,
    '&.ea-forum': {
      maxWidth: 400,
      justifyContent: 'space-around',
      padding: '8px 20px',
    }
  },
  oAuthComment: {
    textAlign: 'center',
    color: theme.palette.grey[600],
    fontSize: 14,
    margin: '8px 0 12px',
  },
  oAuthLink: {
    color: `${theme.palette.text.slightlyDim2} !important`,
    fontSize: 14,
    textAlign: "center",
    flex: 1,
    padding: 8,
    borderRadius: 4,
    border: theme.palette.border.slightlyIntense2,
    "&:hover": {
      backgroundColor: theme.palette.panelBackground.hoverHighlightGrey,
    },
  },
  primaryBtn: {
    background: theme.palette.primary.main,
    color: `${theme.palette.buttons.primaryDarkText} !important`,
    fontSize: '0.9em',
    padding: '6px 12px',
    textTransform: 'uppercase',
    borderRadius: 4
  },
  toggle: {
    cursor: 'pointer',
    color: theme.palette.lwTertiary.main,
    background: "none",
    font: "inherit",
    border: "none",
    padding: "6px 0",
    '&:hover': {
      color: theme.palette.link.dim,
    }
  }
}))

type possibleActions = "login" | "signup" | "pwReset"

const currentActionToButtonText: Record<possibleActions, string> = {
  login: "Log In",
  signup: "Sign Up",
  pwReset: "Request Password Reset"
}

const LoginForm = ({ startingState = "login", returnTo, autoFocus = false }: {
  startingState?: possibleActions,
  returnTo?: string,
  /** Only enable when the form is opened by a user interaction. */
  autoFocus?: boolean,
}) => {
  const { isAF } = useForumType();
  const classes = useStyles(styles);
  const hasSubscribeToCuratedCheckbox = !isAF;

  const { pathname } = useLocation()
  const reCaptchaToken = useRef<string|null>(null);
  const [username, setUsername] = useState<string>("")
  const [password, setPassword] = useState<string>("")
  const [email, setEmail] = useState<string>("")
  const { flash } = useMessages();
  const [currentAction, setCurrentAction] = useState<possibleActions>(startingState)
  const [subscribeToCurated, setSubscribeToCurated] = useState<boolean>(hasSubscribeToCuratedCheckbox)

  const [loginMutation] = useMutation(gql(`
    mutation login($username: String, $password: String) {
      login(username: $username, password: $password) {
        token
      }
    }
  `), {
    errorPolicy: 'all',
    // The server sets the login token as an HttpOnly cookie, which only works
    // through the non-streaming endpoint
    context: { nonStreaming: true },
  })

  const [signupMutation] = useMutation(gql(`
    mutation signup($email: String, $username: String, $password: String, $subscribeToCurated: Boolean, $reCaptchaToken: String, $abTestKey: String) {
      signup(email: $email, username: $username, password: $password, subscribeToCurated: $subscribeToCurated, reCaptchaToken: $reCaptchaToken, abTestKey: $abTestKey) {
        token
      }
    }
  `), {
    errorPolicy: 'all',
    context: { nonStreaming: true },
  })

  const [pwResetMutation] = useMutation(gql(`
    mutation resetPassword($email: String) {
      resetPassword(email: $email)
    }
  `), { errorPolicy: 'all' })

  const [displayedError, setDisplayedError] = useState<string|null>(null);
  const clientId = useClientId();

  const showError = (error: ErrorLike) => {
    setDisplayedError(error.message);
  }
  
  const loginSuccess = useCallback(() => {
    if (returnTo) {
      window.location.href = sanitizeLoginReturnTo(returnTo);
    } else {
      location.reload()
    }
  }, [returnTo])

  const submitFunction = async (e: AnyBecauseTodo) => {
    e.preventDefault();
    const signupAbTestKey = getUserABTestKey({clientId});

    if (currentAction === 'login') {
      const { data, error } = await loginMutation({
        variables: { username, password }
      })
      if (error) {
        showError(error);
      }
      if (data?.login?.token) {
        loginSuccess();
      }
    } else if (currentAction === 'signup') {
      const { data, error } = await signupMutation({
        variables: {
          email, username, password,
          reCaptchaToken: reCaptchaToken.current,
          abTestKey: signupAbTestKey,
          subscribeToCurated
        }
      })
      if (error) {
        showError(error);
      }
      if (data?.signup?.token) {
        loginSuccess();
      }
    } else if (currentAction === 'pwReset') {
      const { data, error } = await pwResetMutation({
        variables: { email }
      })
      if (error) {
        showError(error);
      }
      if (data?.resetPassword) {
        flash(data?.resetPassword)
      }
    }
  }

  const oauthReturnTo = encodeURIComponent(sanitizeLoginReturnTo(returnTo ?? pathname));

  return <ContentStyles contentType="commentExceptPointerEvents">
    {reCaptchaSiteKey && <DeferRender ssr={false}>
      <ReCaptcha verifyCallback={(token) => reCaptchaToken.current = token} action="login/signup"/>
    </DeferRender>}
    <form className={classes.root} onSubmit={submitFunction}>
      {["signup", "pwReset"].includes(currentAction) && <input value={email} type="text" name="email" aria-label="Email" autoComplete="email" placeholder="Email" className={classes.input} onChange={event => setEmail(event.target.value)} />}
      {["signup", "login"].includes(currentAction) && <>
        <input
          value={username} type="text" name="username"
          autoComplete="username"
          autoFocus={autoFocus}
          aria-label={currentAction === "signup" ? "Username" : "Username or email"}
          placeholder={currentAction === "signup" ? "Username" : "Username or email"}
          className={classes.input}
          onChange={event => setUsername(event.target.value)}
        />
        <input
          value={password} type="password" name="password"
          autoComplete={currentAction==="signup" ? "new-password" : "current-password"}
          aria-label="Password"
          placeholder={currentAction === "signup" ? "Create password" : "Password"}
          className={classes.input}
          onChange={event => setPassword(event.target.value)}
        />
      </>}
      <input type="submit" className={classes.submit} value={currentActionToButtonText[currentAction]} />
      
      {currentAction === "signup" && hasSubscribeToCuratedCheckbox &&
        <SignupSubscribeToCurated defaultValue={subscribeToCurated} onChange={(checked: boolean) => setSubscribeToCurated(checked)} />
      }
      <div className={classes.options}>
        {currentAction !== "login" && <button type="button" className={classes.toggle} onClick={() => setCurrentAction("login")}>Log In</button>}
        {currentAction !== "signup" && <button type="button" className={classes.toggle} onClick={() => setCurrentAction("signup")}>Sign Up</button>}
        {currentAction !== "pwReset" && <button type="button" className={classes.toggle} onClick={() => setCurrentAction("pwReset")}>Reset Password</button>}
      </div>
      <>
        <div className={classes.oAuthComment}>or continue with</div>
        <div className={classes.oAuthBlock}>
          <a className={classes.oAuthLink} href={`/auth/google?returnTo=${oauthReturnTo}`}>Google</a>
          <a className={classes.oAuthLink} href={`/auth/github?returnTo=${oauthReturnTo}`}>GitHub</a>
        </div>
      </>
      {displayedError && <div role="alert" className={classes.error}>{displayedError}</div>}
    </form>
  </ContentStyles>;
}

export default LoginForm;

