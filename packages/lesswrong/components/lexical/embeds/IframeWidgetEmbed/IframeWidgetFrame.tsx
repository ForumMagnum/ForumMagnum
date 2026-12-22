import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';
import { useDisableBodyScroll } from '@/components/hooks/useDisableBodyScroll';
import { useGlobalKeydown } from '@/components/common/withGlobalKeydown';
import ForumIcon from '@/components/common/ForumIcon';
import { useTheme, useThemeColor } from '@/components/themes/useTheme';
import { injectIframeWidgetScript, clampIframeHeight, IFRAME_WIDGET_FIT_MESSAGE_TYPE, type IframeWidgetFit } from './iframeResizeScript';
import { isRecord, useIframeWidgetLinkedState } from './iframeWidgetLinkedState';

const THEATER_MESSAGE_TYPE = 'iframe-widget-theater';
const SET_THEATER_MESSAGE_TYPE = 'iframe-widget-theater-set';
const COLOR_SCHEME_MESSAGE_TYPE = 'iframe-widget-color-scheme';

const styles = defineStyles('IframeWidgetFrame', (theme: ThemeType) => ({
  theater: {
    position: 'fixed',
    inset: 0,
    width: 'auto',
    height: 'auto',
    margin: 0,
    border: 'none',
    padding: '48px 32px 32px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    background: 'light-dark(rgba(0,0,0,0.6),rgba(0,0,0,0.8))',
    [breakpoints.down('sm')]: {
      padding: '44px 0 0',
    },
  },
  theaterIframe: {
    flex: '1 1 0',
    minHeight: 0,
    background: theme.palette.background.pageActiveAreaBackground,
  },
  exitButton: {
    position: 'absolute',
    top: 8,
    right: 32,
    width: 32,
    height: 32,
    padding: 4,
    border: 'none',
    background: 'transparent',
    color: theme.palette.text.alwaysWhite,
    cursor: 'pointer',
    [breakpoints.down('sm')]: {
      right: 8,
    },
  },
  exitIcon: {
    width: 24,
    height: 24,
  },
}));

function isTheaterSupported(): boolean {
  return typeof HTMLElement.prototype.showPopover === 'function' && 'userActivation' in navigator;
}

function isOnScreen(element: Element): boolean {
  const rect = element.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
}

/**
 * A widget may only take over the tab in response to something the reader did
 * in it. A gesture inside the widget's frame activates this page too, but so
 * does one anywhere else on the page, and we can't tell them apart. Requiring
 * the widget to be on screen, as one that was just clicked must be, at least
 * rules out a widget the reader isn't looking at.
 */
function mayEnterTheater(iframe: HTMLIFrameElement): boolean {
  return isTheaterSupported() && navigator.userActivation.isActive && isOnScreen(iframe);
}

function handleTheaterMessage(iframe: HTMLIFrameElement|null, event: MessageEvent, setTheaterActive: (active: boolean) => void) {
  if (!iframe || event.source !== iframe.contentWindow) {
    return;
  }
  if (event.data?.type !== SET_THEATER_MESSAGE_TYPE) {
    return;
  }
  if (event.data.active === false) {
    setTheaterActive(false);
    return;
  }
  if (event.data.active !== true || !mayEnterTheater(iframe)) {
    // eslint-disable-next-line no-console
    console.warn('Ignored a request from an iframe widget to enter theater mode: it must be made with {active: true}, from a click or key press');
    return;
  }
  setTheaterActive(true);
}

/**
 * Lets an iframe widget ask to fill most of the tab. The element that
 * `theaterRef` points to is shown in the top layer rather than being moved to
 * the end of the document, because moving an iframe reloads it.
 *
 * Like the linked state, the theater state is sent to the widget both on mount
 * and on load (see useIframeWidgetLinkedState); the first message also tells
 * the widget that theater mode is available.
 */
function useIframeWidgetTheater(iframeRef: RefObject<HTMLIFrameElement|null>, theaterRef: RefObject<HTMLDivElement|null>) {
  const [theaterActive, setTheaterActive] = useState(false);
  const exitTheater = useCallback(() => setTheaterActive(false), []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => handleTheaterMessage(iframeRef.current, event, setTheaterActive);
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [iframeRef]);

  useLayoutEffect(() => {
    const theaterElement = theaterRef.current;
    if (theaterActive && theaterElement && !theaterElement.matches(':popover-open')) {
      theaterElement.showPopover();
    }
  }, [theaterActive, theaterRef]);

  const sendTheaterState = useCallback(() => {
    if (isTheaterSupported()) {
      iframeRef.current?.contentWindow?.postMessage({ type: THEATER_MESSAGE_TYPE, active: theaterActive }, '*');
    }
  }, [iframeRef, theaterActive]);

  useEffect(sendTheaterState, [sendTheaterState]);

  return { theaterActive, exitTheater, sendTheaterState };
}

/**
 * A widget is a separate document, so it doesn't inherit the page's color
 * scheme, and in most browsers can't detect it either: its
 * prefers-color-scheme media queries follow the OS setting, not the site
 * theme. This sends the site theme's color scheme to the script injected into
 * the widget, which sets it as the `color-scheme` of the widget's root element.
 *
 * Like the linked state, it is sent both on mount and on load (see
 * useIframeWidgetLinkedState).
 */
function useIframeWidgetColorScheme(iframeRef: RefObject<HTMLIFrameElement|null>): () => void {
  const colorScheme = useTheme().dark ? 'dark' : 'light';

  const sendColorScheme = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage({ type: COLOR_SCHEME_MESSAGE_TYPE, colorScheme }, '*');
  }, [iframeRef, colorScheme]);

  useEffect(sendColorScheme, [sendColorScheme]);

  return sendColorScheme;
}

function TheaterControls({ onExit }: { onExit: () => void }) {
  const classes = useStyles(styles);
  useDisableBodyScroll();
  const handleKeydown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onExit();
    }
  }, [onExit]);
  useGlobalKeydown(handleKeydown);

  return (
    <button type="button" className={classes.exitButton} onClick={onExit} aria-label="Exit theater mode" title="Exit theater mode (Esc)">
      <ForumIcon icon="Close" className={classes.exitIcon} />
    </button>
  );
}

const getPrimaryColor = (theme: ThemeType) => theme.palette.primary.main;
const getSecondaryColor = (theme: ThemeType) => theme.palette.text.error;

/** The site's fonts and colors, which widgets are given as CSS variables. */
function useIframeWidgetCssVariables(): Record<string, string> {
  const { serifStack, sansSerifStack } = useTheme().palette.fonts;
  const primaryColor = useThemeColor(getPrimaryColor);
  const secondaryColor = useThemeColor(getSecondaryColor);
  return useMemo(() => ({
    '--lw-font-serif': serifStack,
    '--lw-font-sans': sansSerifStack,
    '--lw-primary-color': primaryColor,
    '--lw-secondary-color': secondaryColor,
  }), [serifStack, sansSerifStack, primaryColor, secondaryColor]);
}

function parseFitMessage(data: unknown): IframeWidgetFit|null {
  if (!isRecord(data)) {
    return null;
  }
  const { frameWidth, scale, minTextSize } = data;
  if (typeof frameWidth !== 'number' || typeof scale !== 'number' || (minTextSize !== null && typeof minTextSize !== 'number')) {
    return null;
  }
  return { frameWidth, scale, minTextSize };
}

/**
 * Listens for the reports of how the widget's content fits its frame that the
 * injected script posts when `injectIframeWidgetScript` is given `reportFit`.
 */
function useIframeWidgetFitReports(iframeRef: RefObject<HTMLIFrameElement|null>, onFit: ((fit: IframeWidgetFit) => void)|undefined) {
  useEffect(() => {
    if (!onFit) {
      return;
    }
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow || event.data?.type !== IFRAME_WIDGET_FIT_MESSAGE_TYPE) {
        return;
      }
      const fit = parseFitMessage(event.data);
      if (fit) {
        onFit(fit);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [iframeRef, onFit]);
}

export function IframeWidgetFrame({ srcdoc, apiVersion, title, height, onResize, onFit, className }: {
  srcdoc: string,
  apiVersion: number,
  title: string,
  height: number,
  onResize: (height: number) => void,
  onFit?: (fit: IframeWidgetFit) => void,
  className?: string,
}) {
  const classes = useStyles(styles);
  const cssVariables = useIframeWidgetCssVariables();
  const iframeRef = useRef<HTMLIFrameElement|null>(null);
  const theaterRef = useRef<HTMLDivElement|null>(null);
  const { theaterActive, exitTheater, sendTheaterState } = useIframeWidgetTheater(iframeRef, theaterRef);
  const sendLinkedState = useIframeWidgetLinkedState(iframeRef);
  const sendColorScheme = useIframeWidgetColorScheme(iframeRef);
  useIframeWidgetFitReports(iframeRef, onFit);
  const reportFit = !!onFit;
  const srcdocWithScript = useMemo(
    () => injectIframeWidgetScript(srcdoc, { apiVersion, cssVariables, reportFit }),
    [srcdoc, apiVersion, cssVariables, reportFit],
  );

  const requestResize = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage({ type: 'iframe-widget-request-resize' }, '*');
  }, []);

  useLayoutEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) {
        return;
      }
      if (event.data?.type !== 'iframe-widget-resize') {
        return;
      }
      // In theater mode the frame is sized by the page, not by its content.
      if (!theaterActive) {
        onResize(clampIframeHeight(event.data.height));
      }
    };
    window.addEventListener('message', handleMessage);
    requestResize();
    return () => window.removeEventListener('message', handleMessage);
  }, [onResize, requestResize, theaterActive]);

  const handleLoad = useCallback(() => {
    requestResize();
    sendLinkedState();
    sendTheaterState();
    sendColorScheme();
  }, [requestResize, sendLinkedState, sendTheaterState, sendColorScheme]);

  const handleBackdropClick = useCallback((event: React.MouseEvent) => {
    if (event.target === event.currentTarget) {
      exitTheater();
    }
  }, [exitTheater]);

  return <>
    <div
      ref={theaterRef}
      popover={theaterActive ? 'manual' : undefined}
      className={theaterActive ? classes.theater : undefined}
      onClick={handleBackdropClick}
    >
      {theaterActive && <TheaterControls onExit={exitTheater} />}
      <iframe
        ref={iframeRef}
        srcDoc={srcdocWithScript}
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        title={title}
        data-lexical-iframe-widget="true"
        className={classNames(className, theaterActive && classes.theaterIframe)}
        style={theaterActive ? undefined : {height}}
        onLoad={handleLoad}
      />
    </div>
    {theaterActive && <div style={{height}} />}
  </>;
}
