"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';

const explorePath = '/annual-review/2025/explore/index.html';
const styles = defineStyles('ReviewLibraryExplore', theme => ({
  entrance: {
    position: 'absolute', inset: 0, display: 'block', pointerEvents: 'auto',
    cursor: 'url("/annual-review/2025/wanderer.svg") 12 27, pointer',
    '& span': { opacity: 0, position: 'absolute', left: '5%', top: '45%', padding: '6px 12px', borderRadius: 2,
      font: '15px Georgia, serif', color: theme.palette.text.primary, background: theme.palette.background.paper },
    '&:focus-visible': { outline: '2px solid currentColor', outlineOffset: -2 },
    '&:focus-visible span': { opacity: 1 },
  },
  dialog: {
    position: 'fixed', inset: 0, width: '100%', maxWidth: 'none', height: '100dvh', maxHeight: 'none',
    margin: 0, padding: 0, border: 0, overflow: 'hidden', background: theme.palette.background.paper,
    color: theme.palette.text.primary, '&::backdrop': { background: 'transparent' },
  },
  frame: { display: 'block', width: '100%', height: 'calc(100% - 40px)', border: 0, opacity: 0, transition: 'opacity 360ms ease' },
  ready: { opacity: 1 },
  toolbar: { height: 40, padding: '0 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  back: { padding: '6px 8px', font: '15px Georgia, serif', cursor: 'pointer', color: 'inherit' },
  state: { position: 'absolute', top: '50%', width: '100%', textAlign: 'center', font: '18px Georgia, serif' },
  '@media (prefers-reduced-motion: reduce)': { frame: { transition: 'none' } },
}));

interface Arrival { href: string }

function getDestination(year: number | 'basement', x = .5, depth = .84) {
  const params = new URLSearchParams({year: String(year), x: x.toFixed(3), depth: depth.toFixed(3), arrive: '1'});
  return explorePath + '?' + params.toString();
}

function GameDialog({arrival, onReturn}: {arrival: Arrival, onReturn: () => void}) {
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
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      node.animate([{opacity: 0}, {opacity: 1}], {duration: 300});
    }
    const timeout = window.setTimeout(() => setStatus('failed'), 20000);
    function receive(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data === 'review-library:ready') {
        window.clearTimeout(timeout);
        setStatus('ready');
        frame.current?.focus({preventScroll: true});
      }
      if (event.data === 'review-library:return') close();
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

  return createPortal(<dialog ref={dialog} className={classes.dialog} aria-label="Explore the Review Library"
    onCancel={event => { event.preventDefault(); close(); }}>
    <div className={classes.toolbar}><button type="button" className={classes.back} onClick={close}>← Back to LessWrong</button></div>
    {status !== 'ready' && <div className={classes.state} role="status">{status === 'failed'
      ? 'The library could not be opened.' : 'Entering the library…'}</div>}
    <iframe ref={frame} title="Walk through the LessWrong Review Library" src={arrival.href + '&embed=1'}
      className={classNames(classes.frame, status === 'ready' && classes.ready)}
      onError={() => setStatus('failed')} />
  </dialog>, document.body);
}

export function ReviewLibraryExplore({year}: {year: number | 'basement'}) {
  const classes = useStyles(styles);
  const [arrival, setArrival] = useState<Arrival | null>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const floor = year === 2005 ? 'basement' : year;
  function enter(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    const {left, top, width, height} = event.currentTarget.getBoundingClientRect();
    const href = event.detail === 0 ? getDestination(floor) : getDestination(floor, (event.clientX-left)/width, (event.clientY-top)/height);
    setArrival({href});
  }
  const returnToPainting = useCallback(() => {
    setArrival(null);
    link.current?.focus({preventScroll: true});
  }, []);
  if (typeof floor === 'number' && (floor < 2006 || floor > 2027)) return null;
  return <>
    <a ref={link} href={getDestination(floor)} className={classes.entrance} onClick={enter}>
      <span>{floor === 'basement' ? 'Explore the foundations' : `Explore the ${floor} floor`}</span>
    </a>
    {arrival && <GameDialog arrival={arrival} onReturn={returnToPainting} />}
  </>;
}
