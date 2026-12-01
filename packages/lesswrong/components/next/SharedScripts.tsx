'use client';

import React, { useMemo } from 'react';

import { getEmbeddedStyleLoaderScript } from "@/components/hooks/embedStyles";
import { getSsrInjectedGraphqlLoaderScript } from "@/components/hooks/ssrInjectedGraphql";
import { toEmbeddableJson } from "@/lib/utils/jsonUtils";
import { getInstanceSettings } from "@/lib/getInstanceSettings";
import { globalExternalStylesheets } from "@/themes/globalStyles/externalStyles";
import { disableSuspenseRevealThrottleScript } from "./suspenseRevealThrottle";

// These exist as a client component to avoid the RSC rehydration protocol
// putting them into the initial streamed response chunk twice.
const SharedScriptsInner = () => {
  // Include both forums so this bootstrap stays synchronous and independent
  // of request headers. Setting getters select the forum supplied by callers.
  const publicInstanceSettings = {
    LessWrong: getInstanceSettings('LessWrong').public,
    AlignmentForum: getInstanceSettings('AlignmentForum').public,
  };
  return (<>
      {/* Giving these a precedence makes React send preload headers for
        * them along with the response headers, which reach the browser well
        * before the first HTML does. They're render-blocking and on another
        * origin, so otherwise the first paint waits for a connection that
        * could have been opened earlier. */}
      {globalExternalStylesheets.map(stylesheet => <link key={stylesheet} rel="stylesheet" type="text/css" href={stylesheet} precedence="fonts"/>)}
      <script dangerouslySetInnerHTML={{__html: `window.publicInstanceSettings = ${toEmbeddableJson(publicInstanceSettings)}`}}/>
      <script dangerouslySetInnerHTML={{__html: getEmbeddedStyleLoaderScript()}}/>
      <script dangerouslySetInnerHTML={{__html: getSsrInjectedGraphqlLoaderScript()}}/>
      <script dangerouslySetInnerHTML={{__html: disableSuspenseRevealThrottleScript}}/>
      
      <meta httpEquiv='delegate-ch' content='sec-ch-dpr https://res.cloudinary.com;' />
      <meta httpEquiv="Accept-CH" content="DPR, Viewport-Width, Width"/>
      {/* HACK: These insertion-point markers are <script> tags (rather than
        * <style> tags) because <style> is special-cased in a way that
        * interacts badly with our dynamic insertion leading to a hydration
        * mismatch */}
      <script id="jss-insertion-start"/>
      {/*Style tags are dynamically inserted here*/}
      <script id="jss-insertion-end"/>
  </>)
};

export const SharedScripts = () => {
  return useMemo(() => <SharedScriptsInner/>, []);
}
