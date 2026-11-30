'use client';
import React, { Suspense, useState } from 'react';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { IFRAME_DEFAULT_HEIGHT } from '@/components/lexical/embeds/IframeWidgetEmbed/iframeResizeScript';
import { IframeWidgetFrame } from '@/components/lexical/embeds/IframeWidgetEmbed/IframeWidgetFrame';
import {
  IFRAME_WIDGET_FULL_WIDTH,
  getIframeWidgetApiVersionFromAttributes,
  getIframeWidgetHtmlAttributes,
  getIframeWidgetLayoutFromAttributes,
} from '@/lib/lexical/iframeWidgetLayout';
import { getReaderIframeWidgetFloatStyles } from '@/themes/iframeWidgetFloatStyles';

const iframeWidgetSrcdocQuery = gql(`
  query IframeWidgetSrcdocQuery($widgetId: String!) {
    iframeWidgetSrcdoc(selector: {_id: $widgetId}) {
      result {
        _id
        html
      }
    }
  }
`);

const styles = defineStyles('HydratedIframeWidget', () => ({
  '@global': getReaderIframeWidgetFloatStyles(),
  fallback: {
    width: '100%',
    height: IFRAME_DEFAULT_HEIGHT,
  },
  iframe: {
    display: 'block',
    width: '100%',
    border: 'none',
    borderRadius: 4,
  },
}));

function InlineIframeWidget({ srcdoc, apiVersion, title }: {
  srcdoc: string,
  apiVersion: number,
  title?: string,
}) {
  const classes = useStyles(styles);
  const [height, setHeight] = useState<number>(IFRAME_DEFAULT_HEIGHT);

  return (
    <IframeWidgetFrame
      srcdoc={srcdoc}
      apiVersion={apiVersion}
      title={title ?? 'Embedded widget'}
      height={height}
      onResize={setHeight}
      className={classes.iframe}
    />
  );
}

function HydratedIframeWidgetInner({ widgetId, apiVersion, title }: {
  widgetId: string,
  apiVersion: number,
  title?: string,
}) {
  const { data } = useQuery(iframeWidgetSrcdocQuery, {
    ssr: true,
    variables: { widgetId },
  });

  const srcdoc = data?.iframeWidgetSrcdoc?.result?.html;
  if (!srcdoc) {
    return null;
  }

  return <InlineIframeWidget srcdoc={srcdoc} apiVersion={apiVersion} title={title} />;
}

/**
 * Renders the placeholder that a published document has in place of each
 * iframe widget (see `extractAndReplaceIframeWidgets`). The widget's layout
 * is applied by the styles in `iframeWidgetFloatStyles`, from the attributes
 * on the wrapper.
 * A widget is only floated at the top level of the document; inside another
 * block it fills that block's width.
 */
export function HydratedIframeWidget({ widgetId, attribs, isTopLevel }: {
  widgetId: string,
  attribs: Record<string, string|undefined>,
  isTopLevel: boolean,
}) {
  const classes = useStyles(styles);
  const getAttribute = (name: string) => attribs[name];
  const storedLayout = getIframeWidgetLayoutFromAttributes(getAttribute);
  const layout = isTopLevel ? storedLayout : { ...storedLayout, width: IFRAME_WIDGET_FULL_WIDTH };
  const apiVersion = getIframeWidgetApiVersionFromAttributes(getAttribute);

  return (
    <div className="iframe-widget" data-iframe-widget-id={widgetId} {...getIframeWidgetHtmlAttributes(layout, apiVersion)}>
      <Suspense fallback={<div className={classes.fallback} />}>
        <HydratedIframeWidgetInner widgetId={widgetId} apiVersion={apiVersion} title={attribs.title} />
      </Suspense>
    </div>
  );
}
