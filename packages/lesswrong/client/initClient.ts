import { CLIENT_ID_COOKIE, LOGIN_TOKEN_COOKIE } from "@/lib/cookies/cookies";
import { randomId } from "@/lib/random";
import { backgroundTask } from "@/server/utils/backgroundTask";
import { googleTagManagerInit } from "./ga";

import "@/components/momentjs";
import "./type3";
import './polyfills'

/**
 * These identifiers may or may not have been set on the server, depending on whether the request
 * needs to be cache friendly (and hence may not be unique to this client + tab). Generate them now
 * if they are not set.
 */
function ensureIdentifiers() {
  if (!document.cookie.split('; ').find(row => row.startsWith(CLIENT_ID_COOKIE))) {
    // The API here is confusing but this is the correct way to set a single cookie (and it doesn't overwrite other cookies)
    document.cookie = `${CLIENT_ID_COOKIE}=${randomId()}; path=/; max-age=315360000`;
  }

  if (!window.tabId) {
    window.tabId = randomId();
  }
}

/**
 * Login cookies from before 2026-10-22 don't have the HttpOnly, Secure and
 * SameSite flags, and don't expire for 10 years. The server can't see a
 * cookie's flags, but if the login cookie is readable here then it isn't
 * HttpOnly, so it's one of those.
 */
function refreshLegacyLoginCookie() {
  if (document.cookie.split('; ').some(row => row.startsWith(`${LOGIN_TOKEN_COOKIE}=`))) {
    backgroundTask(fetch("/api/refreshLoginCookie", { method: "POST" }));
  }
}

let clientInitialized = false;

export function initClientOnce() {
  if (clientInitialized) return;
  clientInitialized = true;

  ensureIdentifiers();
  refreshLegacyLoginCookie();
  
  googleTagManagerInit();
}
