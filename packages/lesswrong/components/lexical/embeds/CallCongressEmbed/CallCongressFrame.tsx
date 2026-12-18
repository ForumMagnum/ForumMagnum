'use client';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { clampIframeHeight } from '../IframeWidgetEmbed/iframeResizeScript';

export const CALLCONGRESS_ORIGIN = 'https://callcongress.ai';
export const CALLCONGRESS_EMBED_URL = `${CALLCONGRESS_ORIGIN}/embed?ref=lesswrong`;
export const CALLCONGRESS_EMBED_TITLE = 'Call your representatives in Congress';
export const CALLCONGRESS_EMBED_ALLOW = 'geolocation; clipboard-write; web-share';
const CALLCONGRESS_HEIGHT_MESSAGE = 'callcongress:embed-height';
const INITIAL_HEIGHT = 900;

const styles = defineStyles('CallCongressFrame', () => ({
  iframe: {
    display: 'block',
    width: '100%',
    border: 'none',
  },
}));

export const CallCongressFrame = () => {
  const classes = useStyles(styles);
  const iframeRef = useRef<HTMLIFrameElement|null>(null);
  const [height, setHeight] = useState(INITIAL_HEIGHT);

  useLayoutEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== CALLCONGRESS_ORIGIN || event.source !== iframeRef.current?.contentWindow) {
        return;
      }
      if (event.data?.type !== CALLCONGRESS_HEIGHT_MESSAGE || typeof event.data.height !== 'number') {
        return;
      }
      setHeight(clampIframeHeight(event.data.height));
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return <div className="callcongress-preview">
    <iframe
      ref={iframeRef}
      src={CALLCONGRESS_EMBED_URL}
      title={CALLCONGRESS_EMBED_TITLE}
      allow={CALLCONGRESS_EMBED_ALLOW}
      className={classes.iframe}
      style={{height}}
    />
  </div>;
};
