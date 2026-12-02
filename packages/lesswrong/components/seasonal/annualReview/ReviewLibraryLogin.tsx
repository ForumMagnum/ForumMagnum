"use client";

import React, { useState } from "react";
import { useCurrentUser } from "@/components/common/withUser";
import { defineStyles, useStyles } from "@/components/hooks/useStyles";
import LoginForm from "@/components/users/LoginForm";
import { useLocation } from "@/lib/routeUtil";
import { fetchLibraryIdentity, reviewLibraryGameOrigin } from "./reviewLibraryIdentity";

const styles = defineStyles("ReviewLibraryLogin", theme => ({
  page: {
    maxWidth: 420, margin: "40px auto", padding: "0 24px",
    fontFamily: theme.palette.fonts.sansSerifStack, color: theme.palette.text.primary,
    "& h1": {fontSize: 25},
    "& button": {cursor: "pointer"},
  },
  confirm: {font: "inherit", padding: "8px 14px", color: theme.palette.text.primary, backgroundColor: theme.palette.greyAlpha(0.1)},
}));

export default function ReviewLibraryLogin() {
  const classes = useStyles(styles);
  const user = useCurrentUser();
  const {query} = useLocation();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const embedded = query.embedded === "1";
  const valid = embedded || query.returnOrigin === undefined || query.returnOrigin === reviewLibraryGameOrigin;
  const returnTo = embedded ? "/reviewLibraryLogin?embedded=1" : "/reviewLibraryLogin?returnOrigin=" + encodeURIComponent(reviewLibraryGameOrigin);

  async function confirm() {
    if (busy || !valid) return;
    if (!window.opener || window.opener.closed) {
      setMessage("Open Join visitors in the library to connect this window.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      if (embedded) {
        window.opener.postMessage("review-library:signed-in", window.location.origin);
      } else {
        const ticket = await fetchLibraryIdentity();
        if (!ticket) throw new Error("Your session expired. Sign in again to join library visitors.");
        window.opener.postMessage({type: "review-library:identity", ticket}, reviewLibraryGameOrigin);
      }
      window.close();
      setMessage("Return to the library to continue.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Library sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className={classes.page}>
    <h1>Join LessWrong Library visitors</h1>
    {!valid ? <p>Open Join visitors in the library to start signing in.</p> : <>
      {user ? <>
        <p>Other library visitors will see your LessWrong display name, <strong>{user.displayName}</strong>.</p>
        <button className={classes.confirm} type="button" disabled={busy} onClick={confirm}>Continue as {user.displayName}</button>
      </> : <LoginForm returnTo={returnTo} />}
      {message && <p role="status">{message}</p>}
    </>}
  </main>;
}
