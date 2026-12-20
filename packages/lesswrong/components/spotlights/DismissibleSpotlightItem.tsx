'use client';

import moment from 'moment';
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import Transition from 'react-transition-group/Transition';
import { AnalyticsContext, useTracking } from '../../lib/analyticsEvents';
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { HIDE_SPOTLIGHT_ITEM_PREFIX } from '../../lib/cookies/cookies';
import { SpotlightItem } from "./SpotlightItem";
import { defineStyles, useStyles } from '../hooks/useStyles';
import { SuspenseWrapper } from '../common/SuspenseWrapper';

const spotlightItemFallbackStyles = defineStyles("SpotlightItemFallback", () => ({
  fallback: {
    height: 181,
  },
}));

const SpotlightItemFallback = () => {
  const classes = useStyles(spotlightItemFallbackStyles);
  return <div className={classes.fallback}/>
}

const DismissibleSpotlightItem = ({ spotlight, refetchSpotlight }: {
  spotlight: SpotlightDisplay,
  refetchSpotlight: () => Promise<void>,
}) => {
  const { captureEvent } = useTracking()
  const spotlightDocument = spotlight.post ?? spotlight.sequence ?? spotlight.tag;

  const cookieName = `${HIDE_SPOTLIGHT_ITEM_PREFIX}${spotlightDocument?._id}`; //hiding in one place, hides everywhere
  const [cookies, setCookie] = useCookiesWithConsent([cookieName]);

  const isHidden = useMemo(() => !!cookies[cookieName], [cookies, cookieName]);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const dismissAnimationRef = useRef<Animation|null>(null);

  const cancelDismissAnimation = useCallback(() => {
    dismissAnimationRef.current?.cancel();
    dismissAnimationRef.current = null;
  }, []);

  useEffect(() => cancelDismissAnimation, [cancelDismissAnimation, spotlight._id]);

  const animateDismissal = useCallback(() => {
    cancelDismissAnimation();
    const element = spotlightRef.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const height = element.getBoundingClientRect().height;
    if (!height) return;

    const marginBottom = window.getComputedStyle(element).marginBottom;
    // Keep overflowing artwork visible during the fade; collapse only once it is transparent.
    dismissAnimationRef.current = element.animate([
      { opacity: 1, height: `${height}px`, marginBottom, offset: 0, easing: 'ease-out' },
      { opacity: 0, height: `${height}px`, marginBottom, offset: 0.375, easing: 'ease-in-out' },
      { opacity: 0, height: '0px', marginBottom: '0px', offset: 1 },
    ], { duration: 320, fill: 'forwards' });
  }, [cancelDismissAnimation]);

  const finishDismissal = useCallback((done: () => void) => {
    const animation = dismissAnimationRef.current;
    if (!animation || animation.playState === 'finished') {
      done();
    } else {
      animation.onfinish = done;
    }
  }, []);

  const hideBanner = useCallback(() => {
    setCookie(
      cookieName,
      "true", {
        expires: moment().add(30, 'days').toDate(), //TODO: Figure out actual correct hiding behavior
        path: "/"
      });
    captureEvent("spotlightItemHideItemClicked", { document: spotlightDocument })
  }, [setCookie, cookieName, spotlightDocument, captureEvent]);

  return <AnalyticsContext pageElementContext="spotlightItem">
    <SuspenseWrapper name="SpotlightItem" fallback={<SpotlightItemFallback/>}>
      <Transition
        key={spotlight._id}
        nodeRef={spotlightRef}
        in={!isHidden}
        mountOnEnter
        unmountOnExit
        onEnter={cancelDismissAnimation}
        onExit={animateDismissal}
        addEndListener={finishDismissal}
      >
        <SpotlightItem
          ref={spotlightRef}
          inert={isHidden}
          spotlight={spotlight}
          hideBanner={hideBanner}
          refetchAllSpotlights={refetchSpotlight}
        />
      </Transition>
    </SuspenseWrapper>
  </AnalyticsContext>
}

export default DismissibleSpotlightItem;
