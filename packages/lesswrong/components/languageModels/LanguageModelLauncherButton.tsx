import React, { useCallback, useEffect } from 'react';
import { useTracking } from "../../lib/analyticsEvents";
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { SHOW_LLM_CHAT_COOKIE } from '@/lib/cookies/cookies';
import ForumIcon from "../common/ForumIcon";
import { isE2E } from '@/lib/executionEnvironment';
import { useStyles } from '../hooks/useStyles';
import { defineStyles } from '../hooks/defineStyles';
import { bottomClearOfNarrationPlayer, NARRATION_PLAYER_DOCKED_CLASS } from '../narration/narrationPlayerLayout';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles("LanguageModelLauncherButton", (theme: ThemeType) => ({
  root: {
    position: "fixed",
    bottom: bottomClearOfNarrationPlayer(20),
    right: 80,
    zIndex: theme.zIndexes.languageModelChatButton,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: "50%",
    width: 48,
    height: 48,
    padding: 10,
    cursor: "pointer",
    // TODO: Currently the shadow and animation effects on hover don't show up in darkmode
    boxShadow: `0 1px 6px 0 ${theme.palette.greyAlpha(0.06)}, 0 2px 32px 0 ${theme.palette.greyAlpha(0.16)}`,
    "&:hover": {
      boxShadow: `0 6px 8px ${theme.palette.greyAlpha(0.2)}`
    },
    [breakpoints.down('sm')]: {
      display: "none"
    },
    [`body.${NARRATION_PLAYER_DOCKED_CLASS} &`]: {
      display: "none",
    },
    ...(theme.palette.intercom ? {
      color: theme.palette.text.alwaysBlack,
      backgroundColor: theme.palette?.intercom?.buttonBackground ?? theme.palette.grey[100],
    } : {
      backgroundColor: theme.palette.grey[100],
    })
  },
  icon: {
    witdh: 24,
    height: 24,
  }
}));

export const LanguageModelLauncherButton = ({onClick}: {
  onClick: () => void,
}) => {
  const classes = useStyles(styles);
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

  return <div className={classes.root} onClick={openLlmChat}>
    <ForumIcon icon="Sparkles" className={classes.icon} />
  </div>;
}

export default LanguageModelLauncherButton;
