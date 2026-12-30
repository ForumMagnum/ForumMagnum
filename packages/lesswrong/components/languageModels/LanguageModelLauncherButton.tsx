import React, { useCallback, useEffect } from 'react';
import classNames from 'classnames';
import { useTracking } from "../../lib/analyticsEvents";
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { SHOW_LLM_CHAT_COOKIE } from '@/lib/cookies/cookies';
import ForumIcon from "../common/ForumIcon";
import { isE2E } from '@/lib/executionEnvironment';

export const LanguageModelLauncherButton = ({onClick}: {
  onClick: () => void,
}) => {
  const { captureEvent } = useTracking(); //it is virtuous to add analytics tracking to new components
  const [cookies, setCookie] = useCookiesWithConsent([SHOW_LLM_CHAT_COOKIE]);

  const openLlmChat = useCallback(() => {
    captureEvent("languageModelLauncherButtonClicked");
    onClick();
    setCookie(SHOW_LLM_CHAT_COOKIE, "true", { path: "/" });
  },[captureEvent, setCookie, onClick]);

  useEffect(() => {
    if (cookies[SHOW_LLM_CHAT_COOKIE]==="true" && !isE2E) {
      openLlmChat();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div className={classNames(
    "fixed right-20 bottom-[max(20px,calc(var(--narration-corner-height,0px)_+_12px))] z-language-model-chat-button flex size-12 cursor-pointer items-center justify-center rounded-full bg-[light-dark(#f5f5f5,#424242)]! p-2.5 text-always-black hover:shadow-[0_6px_8px_--alpha(var(--lw-color-grey-alpha)/20%)] max-md:hidden",
    // TODO: Currently the shadow and animation effects on hover don't show up in darkmode
    "shadow-[0_1px_6px_0_--alpha(var(--lw-color-grey-alpha)/6%),0_2px_32px_0_--alpha(var(--lw-color-grey-alpha)/16%)]",
  )} onClick={openLlmChat}>
    <ForumIcon icon="Sparkles" className="h-6" />
  </div>;
}

export default LanguageModelLauncherButton;
