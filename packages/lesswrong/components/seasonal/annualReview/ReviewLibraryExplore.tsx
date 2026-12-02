"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useCurrentUser } from '@/components/common/withUser';
import { useDialog } from '@/components/common/withDialog';
import LoginPopup from '@/components/users/LoginPopup';
import { REVIEW_YEAR } from '@/lib/reviewUtils';
import { useReviewLibraryWanderer } from './ReviewLibraryWanderer';

const reviewLibraryGameOrigin = "https://lesswrong-explore.vercel.app";

const styles = defineStyles('ReviewLibraryExplore', theme => ({
  entrance: {
    position: 'absolute', inset: 0, display: 'block', pointerEvents: 'auto',
    cursor: 'none',
    '& span': { opacity: 0, position: 'absolute', left: '5%', top: '45%', padding: '6px 12px', borderRadius: 2,
      font: '15px Georgia, serif', color: theme.palette.text.primary, background: theme.palette.background.paper },
    '&:focus-visible': { outline: '2px solid currentColor', outlineOffset: -2 },
    '&:focus-visible span': { opacity: 1 },
  },
  hoverArea: { display: 'contents' },
  dialog: {
    // Closed while the game preloads: laid out full size so the hall builds at
    // the right resolution, but invisible and out of reach.
    '&:not([open])': { display: 'block', visibility: 'hidden', pointerEvents: 'none' },
    position: 'fixed', inset: 0, width: '100%', maxWidth: 'none', height: '100dvh', maxHeight: 'none',
    margin: 0, padding: 0, border: 0, overflow: 'hidden', background: theme.palette.background.paper,
    color: theme.palette.text.primary, '&::backdrop': { background: 'transparent' },
    // Opening is answered at once: the page fades to paper with a loading
    // mark, and the hall fades in over it when it is ready.
    '&[open]': { animation: '$appear 240ms ease-out' },
    '@media (prefers-reduced-motion: reduce)': { '&[open]': { animation: 'none' } },
  },
  frame: {
    display: 'block', width: '100%', height: '100%', border: 0,
    transition: 'opacity 500ms ease-out',
  },
  hidden: { opacity: 0 },
  back: {
    position: 'absolute', top: 12, left: 16, zIndex: 1,
    padding: '6px 10px', font: '15px Georgia, serif', cursor: 'pointer', color: 'inherit',
    background: theme.palette.background.paper, border: 0, borderRadius: 3, boxShadow: theme.palette.boxShadow.moreFocused,
  },
  state: {
    position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18,
    font: 'italic 18px Georgia, serif', pointerEvents: 'none',
  },
  marks: { display: 'flex', gap: 14 },
  mark: {
    width: 11, height: 11, border: '1px solid currentColor', transform: 'rotate(45deg)', opacity: .25,
    animation: '$pulse 1.2s ease-in-out infinite',
    '&:nth-child(2)': { animationDelay: '.2s' },
    '&:nth-child(3)': { animationDelay: '.4s' },
    '@media (prefers-reduced-motion: reduce)': { animation: 'none', opacity: .6 },
  },
  '@keyframes appear': { from: { opacity: 0 }, to: { opacity: 1 } },
  '@keyframes pulse': {
    '0%, 100%': { opacity: .25, transform: 'rotate(45deg) scale(.8)' },
    '50%': { opacity: 1, transform: 'rotate(45deg) scale(1)', background: 'currentColor' },
  },
}));

export type Floor = number | 'basement';

/** Where the game opens: a floor, a spot on it, and optionally the sculpture
 * (post id, or a foundation's title) to arrive in front of. */
export function getLibraryDestination(floor: Floor, {x = .5, depth = .84, exhibit}: {x?: number, depth?: number, exhibit?: string} = {}) {
  const params = new URLSearchParams({year: String(floor), x: x.toFixed(3), depth: depth.toFixed(3), arrive: '1'});
  if (exhibit) params.set('exhibit', exhibit);
  return reviewLibraryGameOrigin + '/?' + params.toString();
}

function getEmbeddedDestination(href: string, username: string, preload = false) {
  const url = new URL(href);
  url.searchParams.set('embed', '1');
  url.searchParams.set('parentOrigin', window.location.origin);
  url.searchParams.set('username', username);
  if (preload) url.searchParams.set('preload', '1');
  return url.toString();
}

interface Game {
  src: string
  /** A preloaded game builds the hall hidden, then waits to be told where the visitor is going. */
  preloaded: boolean
  /** Where the visitor is going; null while the game is only preloading. */
  destination: string | null
}

function GameDialog({game, onReturn}: {game: Game, onReturn: () => void}) {
  const classes = useStyles(styles);
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<'loading' | 'waiting' | 'ready' | 'failed'>('loading');
  const leaving = useRef(false);
  const open = game.destination !== null;

  const close = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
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
      if (event.data === 'review-library:preloaded') {
        setStatus(current => current === 'loading' ? 'waiting' : current);
      } else if (event.data === 'review-library:ready') {
        setStatus('ready');
      } else if (event.data === 'review-library:return') {
        close();
      }
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [close]);

  useEffect(() => {
    if (!game.destination || !game.preloaded || status !== 'waiting') return;
    frame.current?.contentWindow?.postMessage({type: 'review-library:enter', destination: new URL(game.destination).search}, reviewLibraryGameOrigin);
  }, [game.destination, game.preloaded, status]);

  useEffect(() => {
    const node = dialog.current;
    if (!open || !node) return;
    node.showModal();
    const timeout = window.setTimeout(() => setStatus(current => current === 'ready' ? current : 'failed'), 20000);
    const scrollLock = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(timeout);
      document.documentElement.style.overflow = scrollLock;
      node.close();
    };
  }, [open]);

  useEffect(() => {
    if (open && status === 'ready') frame.current?.focus({preventScroll: true});
  }, [open, status]);

  return createPortal(<dialog ref={dialog} className={classes.dialog} aria-label="Explore the LessWrong Library"
    onCancel={event => { event.preventDefault(); close(); }}>
    <button type="button" className={classes.back} onClick={close}>← Back to LessWrong</button>
    {open && status !== 'ready' && <div className={classes.state} role="status">
      {status === 'failed' ? 'The library could not be opened.' : <>
        <div className={classes.marks} aria-hidden="true"><span className={classes.mark} /><span className={classes.mark} /><span className={classes.mark} /></div>
        Entering the library…
      </>}
    </div>}
    <iframe ref={frame} title="Walk through the LessWrong Library" src={game.src}
      allow={'microphone ' + reviewLibraryGameOrigin + '; autoplay ' + reviewLibraryGameOrigin}
      className={classNames(classes.frame, status !== 'ready' && classes.hidden)}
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

const LibraryGameContext = createContext<(href: string) => void>(() => {});

/** Opens the library game, from a floor's entrance or from one of its sculptures. */
export function useEnterLibraryGame() {
  return useContext(LibraryGameContext);
}

export function isPlainClick(event: React.MouseEvent) {
  return !(event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0);
}

/** How far the mouse has to wander over the painting before the game starts loading behind it. */
const preloadAfterMovement = 60;

export function ReviewLibraryGameProvider({children}: {children: React.ReactNode}) {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const {openDialog} = useDialog();
  const wanderer = useReviewLibraryWanderer();
  const [game, setGame] = useState<Game | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const movement = useRef(0);
  const username = currentUser?.displayName;
  useEffect(() => {
    if (!username) return;
    const href = takePendingEntry();
    if (href) setGame({src: getEmbeddedDestination(href, username), preloaded: false, destination: href});
  }, [username]);
  const enter = useCallback((href: string) => {
    if (!username) {
      keepPendingEntry(href);
      openDialog({name: 'LoginPopup', contents: ({onClose}) => <LoginPopup onClose={onClose} />});
      return;
    }
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setGame(current => current
      ? {...current, destination: href}
      : {src: getEmbeddedDestination(href, username), preloaded: false, destination: href});
    wanderer.land();
  }, [username, openDialog, wanderer]);
  const returnToPainting = useCallback(() => {
    setGame(null);
    movement.current = 0;
    wanderer.stand();
    returnFocus.current?.focus({preventScroll: true});
  }, [wanderer]);
  function preload(event: React.PointerEvent) {
    if (game || !username || event.pointerType !== 'mouse') return;
    movement.current += Math.abs(event.movementX) + Math.abs(event.movementY);
    if (movement.current < preloadAfterMovement || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    setGame({src: getEmbeddedDestination(getLibraryDestination(REVIEW_YEAR), username, true), preloaded: true, destination: null});
  }
  return <LibraryGameContext.Provider value={enter}>
    <div className={classes.hoverArea} onPointerMove={preload}>{children}</div>
    {game && <GameDialog game={game} onReturn={returnToPainting} />}
  </LibraryGameContext.Provider>;
}

export function ReviewLibraryExplore({floor}: {floor: Floor}) {
  const classes = useStyles(styles);
  const signedIn = !!useCurrentUser();
  const enter = useEnterLibraryGame();
  function onClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    const {left, top, width, height} = event.currentTarget.getBoundingClientRect();
    enter(event.detail === 0 ? getLibraryDestination(floor) : getLibraryDestination(floor, {x: (event.clientX - left) / width, depth: (event.clientY - top) / height}));
  }
  return <a href={getLibraryDestination(floor)} className={classes.entrance} onClick={onClick} data-review-library-entrance="">
    <span>{signedIn ? (floor === 'basement' ? 'Explore the foundations' : `Explore the ${floor} floor`) : 'Sign in to explore the library'}</span>
  </a>;
}
