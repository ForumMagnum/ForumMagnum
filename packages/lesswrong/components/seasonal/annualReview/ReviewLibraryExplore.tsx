"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useCurrentUser } from '@/components/common/withUser';
import { useDialog } from '@/components/common/withDialog';
import LoginPopup from '@/components/users/LoginPopup';
import { useReviewLibraryWanderer } from './ReviewLibraryWanderer';

const reviewLibraryGameOrigin = "https://lesswrong-explore.vercel.app";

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
  toolbar: { height: 40, padding: '0 16px', display: 'flex', alignItems: 'center' },
  back: { padding: '6px 8px', font: '15px Georgia, serif', cursor: 'pointer', color: 'inherit' },
  state: { position: 'absolute', top: '50%', width: '100%', textAlign: 'center', font: '18px Georgia, serif' },
}));

export type Floor = number | 'basement';

function getDestination(floor: Floor, x = .5, depth = .84) {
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

function GameDialog({href, username, onReturn}: {href: string, username: string, onReturn: () => void}) {
  const classes = useStyles(styles);
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const leaving = useRef(false);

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
    function receive(event: MessageEvent) {
      if (leaving.current || event.origin !== reviewLibraryGameOrigin || event.source !== frame.current?.contentWindow) return;
      if (event.data === 'review-library:ready') {
        window.clearTimeout(timeout);
        setStatus('ready');
        frame.current?.focus({preventScroll: true});
      } else if (event.data === 'review-library:return') {
        close();
      }
    }
    window.addEventListener('message', receive);
    const scrollLock = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('message', receive);
      window.clearTimeout(timeout);
      document.documentElement.style.overflow = scrollLock;
      node.close();
    };
  }, [close]);

  return createPortal(<dialog ref={dialog} className={classNames(classes.dialog, status === 'loading' && classes.loading)} aria-label="Explore the LessWrong Library"
    onCancel={event => { event.preventDefault(); close(); }}>
    <div className={classes.toolbar}>
      <button type="button" className={classes.back} onClick={close}>← Back to LessWrong</button>
    </div>
    {status !== 'ready' && <div className={classes.state} role="status">{status === 'failed'
      ? 'The library could not be opened.' : 'Entering the library…'}</div>}
    <iframe ref={frame} title="Walk through the LessWrong Library" src={getEmbeddedDestination(href, username)}
      allow={'microphone ' + reviewLibraryGameOrigin + '; autoplay ' + reviewLibraryGameOrigin}
      className={classes.frame}
      onError={() => setStatus('failed')} />
  </dialog>, document.body);
}

const pendingEntryKey = 'review-library:pending-entry';

/** A visitor who clicks into the library signed out is asked to sign in
 * first; signing in reloads the page, so where they clicked is kept here and
 * the library opens there once they are back. */
function takePendingEntry(floor: Floor): string | null {
  try {
    const raw = window.sessionStorage.getItem(pendingEntryKey);
    if (!raw) return null;
    const pending = JSON.parse(raw);
    if (pending?.floor !== floor) return null;
    window.sessionStorage.removeItem(pendingEntryKey);
    if (typeof pending.href !== 'string' || !pending.href.startsWith(reviewLibraryGameOrigin + '/') || Date.now() - pending.at > 10 * 60 * 1000) return null;
    return pending.href;
  } catch {
    return null;
  }
}

function keepPendingEntry(floor: Floor, href: string) {
  try {
    window.sessionStorage.setItem(pendingEntryKey, JSON.stringify({floor, href, at: Date.now()}));
  } catch {
    // Without storage the visitor clicks in again after signing in.
  }
}

export function ReviewLibraryExplore({floor}: {floor: Floor}) {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const {openDialog} = useDialog();
  const wanderer = useReviewLibraryWanderer();
  const [arrival, setArrival] = useState<string | null>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const signedIn = !!currentUser;
  useEffect(() => {
    if (!signedIn) return;
    const href = takePendingEntry(floor);
    if (href) setArrival(href);
  }, [signedIn, floor]);
  function enter(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    const {left, top, width, height} = event.currentTarget.getBoundingClientRect();
    const href = event.detail === 0 ? getDestination(floor) : getDestination(floor, (event.clientX-left)/width, (event.clientY-top)/height);
    if (!signedIn) {
      keepPendingEntry(floor, href);
      openDialog({name: 'LoginPopup', contents: ({onClose}) => <LoginPopup onClose={onClose} />});
      return;
    }
    setArrival(href);
    wanderer?.land();
  }
  const returnToPainting = useCallback(() => {
    setArrival(null);
    wanderer?.stand();
    link.current?.focus({preventScroll: true});
  }, [wanderer]);
  return <>
    <a ref={link} href={getDestination(floor)} className={classNames(classes.entrance, wanderer && classes.guided)}
      onClick={enter} data-review-library-entrance="">
      <span>{signedIn ? (floor === 'basement' ? 'Explore the foundations' : `Explore the ${floor} floor`) : 'Sign in to explore the library'}</span>
    </a>
    {arrival && currentUser && <GameDialog href={arrival} username={currentUser.displayName} onReturn={returnToPainting} />}
  </>;
}
