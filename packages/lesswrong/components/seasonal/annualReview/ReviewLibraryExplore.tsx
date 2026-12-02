"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useCurrentUserId } from '@/components/common/withUser';
import { useDialog } from '@/components/common/withDialog';
import LoginPopup from '@/components/users/LoginPopup';

import { fetchLibraryIdentity, reviewLibraryGameOrigin } from './reviewLibraryIdentity';
import { useReviewLibraryWanderer } from './ReviewLibraryWanderer';
const styles = defineStyles('ReviewLibraryExplore', theme => ({
  entrance: {
    position: 'absolute', inset: 0, display: 'block', pointerEvents: 'auto',
    cursor: 'url("/annual-review/2025/wanderer.svg") 12 27, pointer',
    '& span': { opacity: 0, position: 'absolute', left: '5%', top: '45%', padding: '6px 12px', borderRadius: 2,
      font: '15px Georgia, serif', color: theme.palette.text.primary, background: theme.palette.background.paper },
    '&:focus-visible': { outline: '2px solid currentColor', outlineOffset: -2 },
    '&:focus-visible span': { opacity: 1 },
  },
  guided: { cursor: 'none' },
  dialog: {
    position: 'fixed', inset: 0, width: '100%', maxWidth: 'none', height: '100dvh', maxHeight: 'none',
    margin: 0, padding: 0, border: 0, overflow: 'hidden', background: theme.palette.background.paper,
    color: theme.palette.text.primary, '&::backdrop': { background: 'transparent' },
  },
  loading: { opacity: 0 },
  frame: { display: 'block', width: '100%', height: 'calc(100% - 40px)', border: 0 },
  toolbar: { height: 40, padding: '0 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  back: { padding: '6px 8px', font: '15px Georgia, serif', cursor: 'pointer', color: 'inherit' },
  login: { display: 'flex', gap: 10, alignItems: 'center', font: '14px Georgia, serif', '& button': {cursor: 'pointer'} },
  state: { position: 'absolute', top: '50%', width: '100%', textAlign: 'center', font: '18px Georgia, serif' },
}));

interface Arrival { href: string }

function getDestination(year: number | 'basement', courtyard: boolean, x = .5, depth = .84) {
  const params = new URLSearchParams({year: String(year), x: x.toFixed(3), depth: depth.toFixed(3), arrive: '1', court: courtyard ? '1' : '0'});
  return reviewLibraryGameOrigin + '/?' + params.toString();
}

function GameDialog({arrival, onReturn}: {arrival: Arrival, onReturn: () => void}) {
  const classes = useStyles(styles);
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const leaving = useRef(false);
  const loginPopup = useRef<Window | null>(null);
  const loginButton = useRef<HTMLButtonElement>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [popupBlocked, setPopupBlocked] = useState(false);

  function openLogin() {
    const popup = window.open('/reviewLibraryLogin?embedded=1', 'library-forum-login', 'popup,width=560,height=680');
    loginPopup.current = popup;
    setPopupBlocked(!popup);
    popup?.focus();
  }

  function cancelLogin() {
    loginPopup.current?.close();
    loginPopup.current = null;
    setNeedsLogin(false);
    setPopupBlocked(false);
    frame.current?.contentWindow?.postMessage({type: 'review-library:identity-error', message: 'Sign-in cancelled.'}, reviewLibraryGameOrigin);
    frame.current?.focus({preventScroll: true});
  }

  useEffect(() => {
    if (needsLogin) loginButton.current?.focus({preventScroll: true});
  }, [needsLogin]);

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
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    const timeout = window.setTimeout(() => setStatus('failed'), 20000);
    const controller = new AbortController();
    let requesting = false;
    async function sendIdentity() {
      const game = frame.current?.contentWindow;
      if (!game || requesting || leaving.current) return;
      requesting = true;
      try {
        const ticket = await fetchLibraryIdentity(controller.signal);
        if (controller.signal.aborted || leaving.current || frame.current?.contentWindow !== game) return;
        if (!ticket) {
          setNeedsLogin(true);
          return;
        }
        setNeedsLogin(false);
        game.postMessage({type: 'review-library:identity', ticket}, reviewLibraryGameOrigin);
        frame.current?.focus({preventScroll: true});
      } catch (error) {
        if (controller.signal.aborted || leaving.current || frame.current?.contentWindow !== game) return;
        game.postMessage({
          type: 'review-library:identity-error',
          message: error instanceof Error ? error.message : 'Sign-in failed. Please try again.',
        }, reviewLibraryGameOrigin);
      } finally {
        requesting = false;
      }
    }
    function receive(event: MessageEvent) {
      if (leaving.current) return;
      if (loginPopup.current && event.source === loginPopup.current && event.origin === window.location.origin && event.data === 'review-library:signed-in') {
        loginPopup.current = null;
        void sendIdentity();
        return;
      }
      if (event.origin !== reviewLibraryGameOrigin || !frame.current?.contentWindow || event.source !== frame.current.contentWindow) return;
      if (event.data === 'review-library:ready') {
        window.clearTimeout(timeout);
        setStatus('ready');
        frame.current.focus({preventScroll: true});
        void sendIdentity();
      } else if (event.data === 'review-library:return') {
        close();
      } else if (event.data?.type === 'review-library:join') {
        void sendIdentity();
      }
    }
    window.addEventListener('message', receive);
    const scrollLock = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      controller.abort();
      loginPopup.current?.close();
      loginPopup.current = null;
      window.removeEventListener('message', receive);
      window.clearTimeout(timeout);
      document.documentElement.style.overflow = scrollLock;
      node.close();
    };
  }, [close]);

  return createPortal(<dialog ref={dialog} className={classNames(classes.dialog, status === 'loading' && classes.loading)} aria-label="Explore the LessWrong Library"
    onCancel={event => { event.preventDefault(); if (needsLogin) cancelLogin(); else close(); }}>
    <div className={classes.toolbar}>
      <button type="button" className={classes.back} onClick={close}>← Back to LessWrong</button>
      {needsLogin && <div className={classes.login}>
        {popupBlocked && <span role="status">Allow the sign-in window and try again.</span>}
        <button ref={loginButton} type="button" onClick={openLogin}>Sign in again to join visitors</button>
        <button type="button" onClick={cancelLogin}>Cancel</button>
      </div>}
    </div>
    {status !== 'ready' && <div className={classes.state} role="status">{status === 'failed'
      ? 'The library could not be opened.' : 'Entering the library…'}</div>}
    <iframe ref={frame} title="Walk through the LessWrong Library" src={arrival.href + '&embed=1&parentOrigin=' + encodeURIComponent(window.location.origin)}
      allow={'microphone ' + reviewLibraryGameOrigin + '; autoplay ' + reviewLibraryGameOrigin}
      className={classes.frame}
      onError={() => setStatus('failed')} />
  </dialog>, document.body);
}

const pendingEntryKey = 'review-library:pending-entry';

/** A visitor who clicks into the library signed out is asked to sign in
 * first; signing in reloads the page, so where they clicked is kept here and
 * the library opens there once they are back. */
function takePendingEntry(entrance: string): string | null {
  try {
    const raw = window.sessionStorage.getItem(pendingEntryKey);
    if (!raw) return null;
    const pending = JSON.parse(raw);
    if (pending?.entrance !== entrance) return null;
    window.sessionStorage.removeItem(pendingEntryKey);
    if (typeof pending.href !== 'string' || !pending.href.startsWith(reviewLibraryGameOrigin + '/') || Date.now() - pending.at > 10 * 60 * 1000) return null;
    return pending.href;
  } catch {
    return null;
  }
}

function keepPendingEntry(entrance: string, href: string) {
  try {
    window.sessionStorage.setItem(pendingEntryKey, JSON.stringify({entrance, href, at: Date.now()}));
  } catch {
    // Without storage the visitor clicks in again after signing in.
  }
}

export function ReviewLibraryExplore({year, courtyard = false}: {year: number | 'basement', courtyard?: boolean}) {
  const classes = useStyles(styles);
  const currentUserId = useCurrentUserId();
  const {openDialog} = useDialog();
  const wanderer = useReviewLibraryWanderer();
  const [arrival, setArrival] = useState<Arrival | null>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const floor = year === 2005 ? 'basement' : year;
  const entrance = floor + (courtyard ? ':court' : '');
  useEffect(() => {
    if (!currentUserId) return;
    const href = takePendingEntry(entrance);
    if (href) setArrival({href});
  }, [currentUserId, entrance]);
  function enter(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    const {left, top, width, height} = event.currentTarget.getBoundingClientRect();
    const href = event.detail === 0 ? getDestination(floor, courtyard) : getDestination(floor, courtyard, (event.clientX-left)/width, (event.clientY-top)/height);
    if (!currentUserId) {
      keepPendingEntry(entrance, href);
      openDialog({name: 'LoginPopup', contents: ({onClose}) => <LoginPopup onClose={onClose} />});
      return;
    }
    setArrival({href});
    wanderer?.land();
  }
  const returnToPainting = useCallback(() => {
    setArrival(null);
    wanderer?.stand();
    link.current?.focus({preventScroll: true});
  }, [wanderer]);
  if (typeof floor === 'number' && (floor < 2006 || floor > 2027)) return null;
  return <>
    <a ref={link} href={getDestination(floor, courtyard)} className={classNames(classes.entrance, wanderer && classes.guided)}
      onClick={enter} data-review-library-entrance="">
      <span>{currentUserId ? (floor === 'basement' ? 'Explore the foundations' : `Explore the ${floor} floor`) : 'Sign in to explore the library'}</span>
    </a>
    {arrival && <GameDialog arrival={arrival} onReturn={returnToPainting} />}
  </>;
}
