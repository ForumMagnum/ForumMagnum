import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useCurrentUser } from '@/components/common/withUser';
import { useDialog } from '@/components/common/withDialog';
import LoginPopup from '@/components/users/LoginPopup';
import { useDisableBodyScroll } from '@/components/hooks/useDisableBodyScroll';
import { useTracking } from '@/lib/analyticsEvents';
import { useHover } from '@/components/common/withHover';

const reviewLibraryGameOrigin = "https://lesswrong-explore.vercel.app";
const washMs = 1400;
const gameTimerIncrementSeconds = 10;

function wandererCursor(image: 'wanderer.svg' | 'wanderer-forward.png' | 'wanderer-back.png') {
  return `url("/annual-review/2025/${image}") 15 27, pointer`;
}

const styles = defineStyles('ReviewLibraryExplore', theme => ({
  entrance: {
    position: 'absolute', inset: 0, display: 'block', pointerEvents: 'auto',
    cursor: wandererCursor('wanderer.svg'),
    '@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)': {
      '&:hover': { animation: '$reviewLibrarySwingLantern 1.2s steps(1, end) infinite' },
    },
    '& span': { opacity: 0, position: 'absolute', left: '5%', top: '45%', padding: '6px 12px', borderRadius: 2,
      font: `15px ${theme.palette.fonts.serifStack}`, color: theme.palette.text.primary, background: theme.palette.background.paper },
    '&:focus-visible': { outline: '2px solid currentColor', outlineOffset: -2 },
    '&:focus-visible span': { opacity: 1 },
  },
  dialog: {
    position: 'fixed', inset: 0, width: '100%', maxWidth: 'none', height: '100dvh', maxHeight: 'none',
    margin: 0, padding: 0, border: 0, overflow: 'hidden', background: theme.palette.background.paper,
    color: theme.palette.text.primary, '&::backdrop': { background: 'transparent' },
    '&[open]': { animation: `$reviewLibraryWash ${washMs}ms ease-in both` },
    '@media (prefers-reduced-motion: reduce)': { '&[open]': { animationDuration: '1ms' } },
  },
  frame: {
    display: 'block', width: '100%', height: '100%', border: 0,
    transition: 'opacity 500ms ease-out',
  },
  hidden: { opacity: 0 },
  back: {
    position: 'absolute', top: 12, left: 16, zIndex: 1,
    padding: '6px 10px', font: `15px ${theme.palette.fonts.serifStack}`, cursor: 'pointer', color: 'inherit',
    background: theme.palette.background.paper, border: 0, borderRadius: 3, boxShadow: theme.palette.boxShadow.moreFocused,
  },
  state: {
    position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18,
    font: `italic 18px ${theme.palette.fonts.serifStack}`, pointerEvents: 'none',
  },
  marks: { display: 'flex', gap: 14 },
  mark: {
    width: 11, height: 11, border: '1px solid currentColor', transform: 'rotate(45deg)', opacity: .25,
    animation: '$reviewLibraryPulse 1.2s ease-in-out infinite',
    '&:nth-child(2)': { animationDelay: '.2s' },
    '&:nth-child(3)': { animationDelay: '.4s' },
    '@media (prefers-reduced-motion: reduce)': { animation: 'none', opacity: .6 },
  },
  '@keyframes reviewLibrarySwingLantern': {
    '0%, 50%, 100%': { cursor: wandererCursor('wanderer.svg') },
    '25%': { cursor: wandererCursor('wanderer-forward.png') },
    '75%': { cursor: wandererCursor('wanderer-back.png') },
  },
  '@keyframes reviewLibraryWash': {
    from: { backgroundColor: theme.palette.greyAlpha(0), backdropFilter: 'blur(0px)' },
    to: { backgroundColor: theme.palette.background.paper, backdropFilter: 'blur(14px)' },
  },
  '@keyframes reviewLibraryPulse': {
    '0%, 100%': { opacity: .25, transform: 'rotate(45deg) scale(.8)' },
    '50%': { opacity: 1, transform: 'rotate(45deg) scale(1)', background: 'currentColor' },
  },
}));

function getLibraryDestination(floor: number | 'basement', {x = .5, depth = .84}: {x?: number, depth?: number} = {}) {
  const params = new URLSearchParams({year: String(floor), x: x.toFixed(3), depth: depth.toFixed(3), arrive: '1'});
  return reviewLibraryGameOrigin + '/?' + params.toString();
}

function getEmbeddedDestination(href: string, username: string) {
  const url = new URL(href);
  url.searchParams.set('embed', '1');
  url.searchParams.set('parentOrigin', window.location.origin);
  url.searchParams.set('username', username);
  return url.toString();
}

interface ClickedPanel {
  panel: HTMLElement
  origin: string
}

interface LibraryEntry {
  src: string
  clicked?: ClickedPanel
}

function zoomIntoPanel(clicked: ClickedPanel | undefined): Animation | null {
  if (!clicked || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const {panel, origin} = clicked;
  return panel.animate({scale: ['1', '1.06'], transformOrigin: [origin, origin]}, {duration: washMs, easing: 'ease-in', fill: 'forwards'});
}

function GameDialog({entry, onReturn}: {entry: LibraryEntry, onReturn: () => void}) {
  const classes = useStyles(styles);
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const zoom = useRef<Animation | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [washed, setWashed] = useState(false);
  const leaving = useRef(false);
  useDisableBodyScroll();

  const close = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    zoom.current?.cancel();
    const node = dialog.current;
    function finish() {
      node?.close();
      onReturn();
    }
    if (node && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      node.animate([{opacity: 1}, {opacity: 0}], {duration: 200, fill: 'forwards'}).finished.then(finish, finish);
    } else {
      finish();
    }
  }, [onReturn]);

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (leaving.current || event.origin !== reviewLibraryGameOrigin || event.source !== frame.current?.contentWindow) return;
      if (event.data === 'review-library:ready') {
        setStatus('ready');
      } else if (event.data === 'review-library:return') {
        close();
      }
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [close]);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    zoom.current = zoomIntoPanel(entry.clicked);
    const timeout = window.setTimeout(() => setStatus(current => current === 'ready' ? current : 'failed'), 20000);
    return () => {
      window.clearTimeout(timeout);
      zoom.current?.cancel();
      node.close();
    };
  }, [entry]);

  const playing = status === 'ready';
  const { captureEvent } = useTracking({eventType: 'reviewLibraryGameTimer'});
  useEffect(() => {
    if (!playing) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') captureEvent(undefined, {increment: gameTimerIncrementSeconds});
    }, gameTimerIncrementSeconds * 1000);
    return () => window.clearInterval(interval);
  }, [playing, captureEvent]);

  const arrived = washed && playing;
  useEffect(() => {
    if (arrived) frame.current?.focus({preventScroll: true});
  }, [arrived]);

  return createPortal(<dialog ref={dialog} className={classes.dialog} aria-label="Explore the LessWrong Library"
    onCancel={event => { event.preventDefault(); close(); }}
    onAnimationEnd={event => { if (event.target === event.currentTarget) setWashed(true); }}>
    <button type="button" className={classes.back} onClick={close}>← Back to LessWrong</button>
    {washed && status !== 'ready' && <div className={classes.state} role="status">
      {status === 'failed' ? 'The library could not be opened.' : <>
        <div className={classes.marks} aria-hidden="true"><span className={classes.mark} /><span className={classes.mark} /><span className={classes.mark} /></div>
        Entering the library…
      </>}
    </div>}
    <iframe ref={frame} title="Walk through the LessWrong Library" src={entry.src}
      allow={'microphone ' + reviewLibraryGameOrigin + '; autoplay ' + reviewLibraryGameOrigin}
      className={classNames(classes.frame, !arrived && classes.hidden)}
      onError={() => setStatus('failed')} />
  </dialog>, document.body);
}

const pendingEntryKey = 'review-library:pending-entry';

/** A visitor who clicks into the library signed out is asked to sign in
 * first; signing in reloads the page, so where they clicked is kept here and
 * the library opens there once they are back. */
function takePendingEntry(): string | null {
  try {
    const raw = window.sessionStorage.getItem(pendingEntryKey);
    if (!raw) return null;
    window.sessionStorage.removeItem(pendingEntryKey);
    const pending = JSON.parse(raw);
    if (typeof pending?.href !== 'string' || !pending.href.startsWith(reviewLibraryGameOrigin + '/') || typeof pending.at !== 'number' || Date.now() - pending.at > 10 * 60 * 1000) return null;
    return pending.href;
  } catch {
    return null;
  }
}

function keepPendingEntry(href: string) {
  try {
    window.sessionStorage.setItem(pendingEntryKey, JSON.stringify({href, at: Date.now()}));
  } catch {
    // Without storage the visitor clicks in again after signing in.
  }
}

const LibraryGameContext = createContext<((href: string, clicked?: ClickedPanel) => void) | null>(null);
const LibraryGameOpenContext = createContext(false);

export function useLibraryGameOpen() {
  return useContext(LibraryGameOpenContext);
}

function useEnterLibraryGame() {
  const enter = useContext(LibraryGameContext);
  if (!enter) throw new Error('useEnterLibraryGame must be used inside a ReviewLibraryGameProvider');
  return enter;
}

function isPlainClick(event: React.MouseEvent) {
  return !(event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0);
}

function clickedPanel(event: React.MouseEvent<HTMLAnchorElement>): ClickedPanel | undefined {
  const panel = event.currentTarget.closest('[data-court-panel]');
  if (!(panel instanceof HTMLElement)) return undefined;
  const {left, top} = panel.getBoundingClientRect();
  return {panel, origin: `${event.clientX - left}px ${event.clientY - top}px`};
}

export function ReviewLibraryGameProvider({children}: {children: React.ReactNode}) {
  const currentUser = useCurrentUser();
  const {openDialog} = useDialog();
  const [entry, setEntry] = useState<LibraryEntry | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const username = currentUser?.displayName;
  useEffect(() => {
    if (!username) return;
    const href = takePendingEntry();
    if (href) setEntry({src: getEmbeddedDestination(href, username)});
  }, [username]);
  const enter = useCallback((href: string, clicked?: ClickedPanel) => {
    if (!username) {
      keepPendingEntry(href);
      openDialog({name: 'LoginPopup', contents: ({onClose}) => <LoginPopup onClose={onClose} />});
      return;
    }
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setEntry({src: getEmbeddedDestination(href, username), clicked});
  }, [username, openDialog]);
  const returnToPainting = useCallback(() => {
    setEntry(null);
    returnFocus.current?.focus({preventScroll: true});
  }, []);
  return <LibraryGameContext.Provider value={enter}>
    <LibraryGameOpenContext.Provider value={!!entry}>{children}</LibraryGameOpenContext.Provider>
    {entry && <GameDialog entry={entry} onReturn={returnToPainting} />}
  </LibraryGameContext.Provider>;
}

export function ReviewLibraryExplore({floor, analyticsTarget, children}: {
  floor: number | 'basement'
  analyticsTarget: string
  children?: string
}) {
  const classes = useStyles(styles);
  const signedIn = !!useCurrentUser();
  const enter = useEnterLibraryGame();
  const href = getLibraryDestination(floor);
  const { captureEvent } = useTracking({eventType: "linkClicked", eventProps: {to: href, reviewLibraryTarget: analyticsTarget}});
  const { eventHandlers } = useHover({eventProps: {reviewLibraryTarget: analyticsTarget}});
  function onClick(event: React.MouseEvent<HTMLAnchorElement>) {
    captureEvent(undefined, {buttonPressed: event.button});
    if (!isPlainClick(event)) return;
    event.preventDefault();
    if (children || event.detail === 0) {
      enter(href);
      return;
    }
    const {left, top, width, height} = event.currentTarget.getBoundingClientRect();
    enter(getLibraryDestination(floor, {x: (event.clientX - left) / width, depth: (event.clientY - top) / height}), clickedPanel(event));
  }
  if (children) return <a href={href} aria-haspopup="dialog" onClick={onClick} {...eventHandlers}>{children}</a>;
  return <a href={href} className={classes.entrance} onClick={onClick} {...eventHandlers}>
    <span>{signedIn ? `Explore the ${floor}${floor === 'basement' ? '' : ' floor'}` : 'Sign in to explore the library'}</span>
  </a>;
}
