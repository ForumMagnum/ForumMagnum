import type { ErrorEvent, StackFrame } from '@/lib/sentryWrapper';

/**
 * Which browser errors are worth a Sentry event. The DSN takes 200 events an
 * hour, and in December 2026 that was used up in 167 of 169 hours, about 90%
 * of it by errors no change of ours could fix: crawlers, scrapers, browser
 * extensions, translated pages and dropped connections. Each of those took the
 * place of an error of ours, which was then dropped.
 */
export type BrowserErrorKind =
  /** In one of our scripts. */
  | 'ours'
  /** A request that got no answer: offline, navigated away, blocked. */
  | 'network'
  /**
   * A script of ours that arrived as something other than JavaScript and
   * failed to parse, like Vercel's bot challenge page answering a bot's
   * request for a chunk.
   */
  | 'blocked'
  /**
   * Thrown in a script that isn't ours, even when called from ours: Google
   * Tag Manager's tags, OneTrust, browser extensions, what in-app browsers
   * and scrapers put into the page.
   */
  | 'theirs'
  /** React finding the page changed under it by a page translator. */
  | 'translated'
  /** No stack to tell from. */
  | 'unknown';

/** The share of each kind that is sent, so that an outage still shows up. */
const SAMPLE_RATES: Record<BrowserErrorKind, number> = {
  ours: 1,
  network: 0.01,
  blocked: 0.01,
  unknown: 0.01,
  theirs: 0,
  translated: 0,
};

/** At most this many events from one page load, so that one stuck in a loop can't use up the hour. */
const MAX_EVENTS_PER_PAGE = 20;

const AUTOMATED_USER_AGENT = /[a-z]bot\/|bot;|crawler|spider|GoogleOther|Google-InspectionTool|HeadlessChrome|Lighthouse|Yeti\/|webindexer|externalhit|externalagent/i;

const NETWORK_FAILURE = /^(Failed to fetch|Load failed|NetworkError when attempting to fetch resource|fetch failed|Network request failed|The network connection was lost)/;

const EXTENSION = /^(chrome|moz|safari|safari-web)-extension:\/\//;

/**
 * Crawlers and browsers driven by a script (Playwright, Puppeteer, Selenium
 * set navigator.webdriver) don't report errors at all. In December 2026 they
 * sent about half of all events: Google's GoogleOther crawler alone 38%,
 * which Sentry's own crawler filter misses.
 */
export function isAutomatedBrowser(): boolean {
  return navigator.webdriver || AUTOMATED_USER_AGENT.test(navigator.userAgent);
}

// Our scripts are all served from /_next/. The SDK rewrites every script's
// address to app:///<path> before beforeSend sees it, other sites' too.
const isOurs = (frame: StackFrame) => !!frame.filename?.includes('/_next/');

// A built-in (JSON.parse, Safari's [native code], Firefox's self-hosted code)
// isn't where an error comes from: the frame below it says whose call it was.
// Code without a file but with a line number was eval'd into the page, which
// isn't ours either; seen through the SDK's wrapper of a timer or listener,
// it would otherwise pass for the wrapper in our bundle.
const isBuiltIn = (frame: StackFrame) =>
  /^(\[native code\]|native|self-hosted)$/.test(frame.filename ?? '')
  || ((!frame.filename || frame.filename === '<anonymous>') && !frame.lineno);

export function browserErrorKind(event: ErrorEvent): BrowserErrorKind {
  // Without findLast or at(), which the oldest browsers we still see lack
  const values = event.exception?.values ?? [];
  const exception = values[values.length - 1];
  if (!exception) {
    return 'ours';
  }
  if (NETWORK_FAILURE.test(exception.value ?? '')) {
    return 'network';
  }
  const frames = exception.stacktrace?.frames ?? [];
  const thrownIn = frames.filter((frame) => !isBuiltIn(frame)).pop();
  if (!thrownIn) {
    return 'unknown';
  }
  if (EXTENSION.test(thrownIn.filename ?? '') || !isOurs(thrownIn)) {
    return 'theirs';
  }
  // A script that failed to parse as a whole has only itself on the stack
  if (exception.type === 'SyntaxError' && frames.length === 1) {
    return 'blocked';
  }
  const translated = /\btranslated-(ltr|rtl)\b/.test(document.documentElement.className);
  if (translated && exception.type === 'NotFoundError') {
    return 'translated';
  }
  return 'ours';
}

let eventsThisPage = 0;

/** Whether to send an event, which is tagged with its kind (error_kind) when it is. */
export function keepBrowserError(event: ErrorEvent): boolean {
  const kind = browserErrorKind(event);
  if (eventsThisPage >= MAX_EVENTS_PER_PAGE || Math.random() >= SAMPLE_RATES[kind]) {
    return false;
  }
  eventsThisPage++;
  event.tags = { ...event.tags, error_kind: kind };
  return true;
}
