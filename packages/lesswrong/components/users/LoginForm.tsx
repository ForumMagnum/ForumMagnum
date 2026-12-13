import { useForumType } from '@/components/hooks/useForumType';
import React, { useCallback, useRef, useState } from 'react';
import { curatedSignupDefaultSetting, oAuthLoginProvidersSetting, osaiUpdatesCheckboxSetting, reCaptchaSiteKey } from '../../lib/instanceSettings';
import { useMutation } from "@apollo/client/react";
import { gql } from '@/lib/generated/gql-codegen';
import { useMessages } from '../common/withMessages';
import { getUserABTestKey } from '../../lib/abTestImpl';
import { useClientId } from '../hooks/useClientId.ts';
import { useLocation } from '../../lib/routeUtil';
import SignupHumanCheck from '../osai/SignupHumanCheck';
import ContentStyles from "../common/ContentStyles";
import ReCaptcha from "../common/ReCaptcha";
import SignupSubscribeToCurated, { SignupOsaiUpdates } from "./SignupSubscribeToCurated";
import DeferRender from '../common/DeferRender';
import { ErrorLike } from '@apollo/client';
import { defineStyles, useStyles } from '../hooks/useStyles.tsx';
import { sanitizeLoginReturnTo } from '@/lib/auth/loginNotices';
import LoginFormHeading from '../osai/LoginFormHeading';

const styles = defineStyles('LoginForm', (theme: ThemeType) => ({
  root: {
    wordBreak: "normal",
    padding: 16,
    marginTop: 0,
    marginBottom: 0,
    width: 252
  }, 
  input: {
    font: 'inherit',
    color: 'inherit',
    display: 'block',
    fontSize: '1.2rem',
    marginBottom: 8,
    padding: 8,
    backgroundColor: theme.palette.panelBackground.darken03,
    width: '100%'
  },
  submit: {
    font: 'inherit',
    color: theme.palette.text.alwaysWhite,
    background: theme.palette.buttons.alwaysPrimary,
    display: 'block',
    textTransform: 'uppercase',
    width: '100%',
    height: 40,
    marginTop: 16,
    cursor: 'pointer',
    fontSize: '1rem',
    '&:disabled': { opacity: 0.6, cursor: 'default' },
  }, 
  error: {
    padding: 8,
    color: theme.palette.error.main 
  },
  options: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '1rem',
    marginTop: 4,
    padding: 4
  },
  oAuthBlock: {
    display: 'flex',
    justifyContent: 'space-between',
    '&.ea-forum': {
      maxWidth: 400,
      justifyContent: 'space-around',
      padding: '8px 20px',
    }
  },
  oAuthComment: {
    textAlign: 'center',
    fontSize: '0.8em',
    margin: 10
  },
  oAuthLink: {
    color: `${theme.palette.text.slightlyDim2} !important`,
    fontSize: '0.9em',
    padding: 6,
    textTransform: 'uppercase'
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
    font: 'inherit',
    color: 'inherit',
    background: 'none',
    border: 'none',
    padding: '8px 0',
    cursor: 'pointer',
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

/** The account already exists by now, so a failure here shouldn't look like a failed sign-up. */
async function requestOsaiUpdates() {
  try {
    const response = await fetch("/api/osaiUpdates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error("Could not request OSAI Defense updates:", e);
  }
}

const LoginForm = ({ startingState = "login", returnTo, autoFocus = false }: {
  startingState?: possibleActions,
  returnTo?: string,
  /** Only enable when the form is opened by a user interaction. */
  autoFocus?: boolean,
}) => {
  const { isAF, forumType } = useForumType();
  const classes = useStyles(styles);
  const hasSubscribeToCuratedCheckbox = !isAF;

  const { pathname } = useLocation()
  const reCaptchaToken = useRef<string|null>(null);
  const [humanCheckKey, setHumanCheckKey] = useState(0);
  const [username, setUsername] = useState<string>("")
  const [password, setPassword] = useState<string>("")
  const [email, setEmail] = useState<string>("")
  const { flash } = useMessages();
  const [currentAction, setCurrentAction] = useState<possibleActions>(startingState)
  const [subscribeToCurated, setSubscribeToCurated] = useState<boolean>(hasSubscribeToCuratedCheckbox && curatedSignupDefaultSetting.get(forumType))
  // Starts unticked: joining the mailing list should be a choice.
  const [osaiUpdates, setOsaiUpdates] = useState(false);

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
  // A second click while a request runs made sign-up fail with "Email address is already taken"
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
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
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    let navigating = false;
    try {
      navigating = await submitOnce();
    } finally {
      if (!navigating) {
        submitting.current = false;
        setBusy(false);
      }
    }
  }

  // Returns true when the page is about to navigate away
  const submitOnce = async (): Promise<boolean> => {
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
        return true;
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
        if (reCaptchaToken.current) {
          reCaptchaToken.current = null;
          setHumanCheckKey(key => key + 1);
        }
      }
      if (data?.signup?.token) {
        if (osaiUpdates) await requestOsaiUpdates();
        loginSuccess();
        return true;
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
    return false;
  }

  const oAuthProviders = oAuthLoginProvidersSetting.get(forumType);
  const oauthReturnTo = encodeURIComponent(sanitizeLoginReturnTo(returnTo ?? pathname));

  return <ContentStyles contentType="commentExceptPointerEvents">
    {reCaptchaSiteKey && <DeferRender ssr={false}>
      <ReCaptcha verifyCallback={(token) => reCaptchaToken.current = token} action="login/signup"/>
    </DeferRender>}
    <form className={classes.root} onSubmit={submitFunction}>
      <LoginFormHeading action={currentAction} />
      {["signup", "pwReset"].includes(currentAction) && <input value={email} type="email" name="email" autoComplete="email" aria-label="email" placeholder="Email" className={classes.input} onChange={event => setEmail(event.target.value)} />}
      {["signup", "login"].includes(currentAction) && <>
        <input
          value={username} type="text" name="username"
          autoComplete="username"
          autoFocus={autoFocus}
          placeholder={currentAction === "signup" ? "Username" : "Username or email"}
          aria-label={currentAction === "signup" ? "username" : "username or email"}
          className={classes.input}
          onChange={event => setUsername(event.target.value)}
        />
        <input
          value={password} type="password" name="password"
          autoComplete={currentAction==="signup" ? "new-password" : "current-password"}
          placeholder={(currentAction==="signup") ? "Create a password" : "Password"}
          aria-label={(currentAction==="signup") ? "create password" : "password"}
          className={classes.input}
          onChange={event => setPassword(event.target.value)}
        />
      </>}
      {currentAction === "signup" && <SignupHumanCheck key={humanCheckKey} onToken={(token) => reCaptchaToken.current = token} />}
      {currentAction === "signup" && hasSubscribeToCuratedCheckbox &&
        <SignupSubscribeToCurated defaultValue={subscribeToCurated} onChange={(checked: boolean) => setSubscribeToCurated(checked)} />
      }
      {currentAction === "signup" && osaiUpdatesCheckboxSetting.get(forumType) &&
        <SignupOsaiUpdates checked={osaiUpdates} onChange={setOsaiUpdates} />
      }
      <input type="submit" className={classes.submit} value={currentActionToButtonText[currentAction]} disabled={busy} />
      <div className={classes.options}>
        {currentAction !== "login" && <button type="button" className={classes.toggle} onClick={() => setCurrentAction("login")}>Log In</button>}
        {currentAction !== "signup" && <button type="button" className={classes.toggle} onClick={() => setCurrentAction("signup")}>Sign Up</button>}
        {currentAction !== "pwReset" && <button type="button" className={classes.toggle} onClick={() => setCurrentAction("pwReset")}>Reset Password</button>}
      </div>
      {oAuthProviders.length > 0 && <>
        <div className={classes.oAuthComment}>...or continue with</div>
        <div className={classes.oAuthBlock}>
          {oAuthProviders.map(provider =>
            <a key={provider} className={classes.oAuthLink} href={`/auth/${provider}?returnTo=${oauthReturnTo}`}>{provider.toUpperCase()}</a>
          )}
        </div>
      </>}
      {displayedError && <div className={classes.error}>{displayedError}</div>}
    </form>
  </ContentStyles>;
}

export default LoginForm;

