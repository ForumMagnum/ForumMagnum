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
import { sanitizeLoginReturnTo } from '@/lib/auth/loginNotices';

const INPUT_CLASSES = "mb-2 block w-full bg-panel-darken03 p-2 text-[1.2rem]! text-inherit [font:inherit]";
const OAUTH_LINK_CLASSES = "p-1.5 text-[0.9em] text-slightly-dim2! uppercase";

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
    <form className="my-0 w-[252px] p-4 [word-break:normal]" onSubmit={submitFunction}>
      {["signup", "pwReset"].includes(currentAction) && <input value={email} type="text" name="email" placeholder="email" className={INPUT_CLASSES} onChange={event => setEmail(event.target.value)} />}
      {["signup", "login"].includes(currentAction) && <>
        <input
          value={username} type="text" name="username"
          autoComplete="username"
          autoFocus={autoFocus}
          placeholder={currentAction === "signup" ? "username" : "username or email"}
          className={INPUT_CLASSES}
          onChange={event => setUsername(event.target.value)}
        />
        <input
          value={password} type="password" name="password"
          autoComplete={currentAction==="signup" ? "new-password" : "current-password"}
          placeholder={(currentAction==="signup") ? "create password" : "password"}
          className={INPUT_CLASSES}
          onChange={event => setPassword(event.target.value)}
        />
      </>}
      <input type="submit" className="mt-4 block h-8 w-full cursor-pointer bg-grey-200 text-[1rem]! text-inherit uppercase [font:inherit]" value={currentActionToButtonText[currentAction]} />
      
      {currentAction === "signup" && hasSubscribeToCuratedCheckbox &&
        <SignupSubscribeToCurated defaultValue={subscribeToCurated} onChange={(checked: boolean) => setSubscribeToCurated(checked)} />
      }
      <div className="mt-1 flex justify-between p-1 text-[1rem]">
        {currentAction !== "login" && <span className="cursor-pointer hover:text-dim" onClick={() => setCurrentAction("login")}> Log In </span>}
        {currentAction !== "signup" && <span className="cursor-pointer hover:text-dim" onClick={() => setCurrentAction("signup")}> Sign Up </span>}
        {currentAction !== "pwReset" && <span className="cursor-pointer hover:text-dim" onClick={() => setCurrentAction("pwReset")}> Reset Password </span>}
      </div>
      <>
        <div className="m-2.5 text-center text-[0.8em]">...or continue with</div>
        <div className="flex justify-between [&.ea-forum]:max-w-[400px] [&.ea-forum]:justify-around [&.ea-forum]:px-5 [&.ea-forum]:py-2">
          <a className={OAUTH_LINK_CLASSES} href={`/auth/google?returnTo=${oauthReturnTo}`}>GOOGLE</a>
          <a className={OAUTH_LINK_CLASSES} href={`/auth/github?returnTo=${oauthReturnTo}`}>GITHUB</a>
        </div>
      </>
      {displayedError && <div className="p-2 text-error-main">{displayedError}</div>}
    </form>
  </ContentStyles>;
}

export default LoginForm;

