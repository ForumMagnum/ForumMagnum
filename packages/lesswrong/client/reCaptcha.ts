import { getCookiePreferences } from '../lib/cookies/utils';
import { isAnyTest, isServer } from '../lib/executionEnvironment';
import { reCaptchaSiteKey } from '@/lib/instanceSettings';

declare global {
  interface Window {
    onReCaptchaLoaded: () => void;
    recaptchaLoaded: boolean;
  }
}

if (!isAnyTest) {
  window.onReCaptchaLoaded = function() {
    window.recaptchaLoaded = true;
  }
}

let reCaptchaRequested = false;
let reCaptchaInitialized = false;

/**
 * Load ReCaptcha, but only once a component that needs a token (ie the signup
 * form) has asked for it. ReCaptcha's client keeps scheduler queues that are
 * fed by page activity but drained by timers borrowed from a hidden iframe; if
 * that iframe is ever detached, the queues grow without bound, which leaked
 * gigabytes in long-lived tabs (GitHub issue #13337).
 */
export async function requestReCaptcha() {
  reCaptchaRequested = true;
  await initReCaptcha();
}

/**
 * Check for cookie preferences and initialize ReCaptcha if analytics cookies are allowed.
 * Unfortunately checking for cookie preferences makes it a lot less useful for preventing spam,
 * but it will still work outside GDPR countries at least.
 */
export async function initReCaptcha() {
  if (isServer || !reCaptchaRequested || reCaptchaInitialized) {
    return;
  }

  const { cookiePreferences } = await getCookiePreferences();

  const analyticsCookiesAllowed = cookiePreferences.includes("analytics");

  if (!analyticsCookiesAllowed) {
    // eslint-disable-next-line no-console
    console.log("Not initializing ReCaptcha because analytics cookies are not allowed");
    return;
  }

  // Load and run ReCaptcha script on client
  const script = document.createElement('script');
  script.src = `https://www.google.com/recaptcha/api.js?onload=onReCaptchaLoaded&render=${reCaptchaSiteKey}`;
  document.body.appendChild(script);

  reCaptchaInitialized = true;
}
