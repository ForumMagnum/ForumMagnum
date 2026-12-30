import React from 'react';
import { Card } from "@/components/widgets/Paper";
import CloseIcon from '@/lib/vendor/@material-ui/icons/src/Close';
import { useLlmChat } from './LlmChatWrapper';
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { LLM_CHAT_EXPANDED, SHOW_LLM_CHAT_COOKIE } from '@/lib/cookies/cookies';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import classNames from 'classnames';
import LWTooltip from "../common/LWTooltip";
import ForumIcon from "../common/ForumIcon";
import { LanguageModelChat } from './LanguageModelChat';

const ICON_CLASSES = "ml-0.5 h-5 cursor-pointer text-grey-400 hover:text-grey-600";

const PLACEHOLDER_TITLE = "LLM Chat: New Conversation"

const PopupLanguageModelChat = ({onClose}: {
  onClose: () => void,
}) => {
  const { currentConversation } = useLlmChat();
  const [cookies, setCookie] = useCookiesWithConsent([SHOW_LLM_CHAT_COOKIE, LLM_CHAT_EXPANDED]);
  const expanded = cookies[LLM_CHAT_EXPANDED] === "true";

  const title = currentConversation?.title ?? PLACEHOLDER_TITLE;

  const handleClose = () => {
    setCookie(SHOW_LLM_CHAT_COOKIE, "false", { path: "/" });
    onClose();
  }

  const toggleExpanded = () => {
    setCookie(LLM_CHAT_EXPANDED, expanded ? "false" : "true", { path: "/"})
  }

  return <Card className={classNames(
    "fixed right-2 bottom-2 z-language-model-chat max-h-[calc(100vh_-_80px)] bg-panel-default max-md:hidden",
    expanded ? "w-[650px]" : "w-[500px]",
  )}>
    <AnalyticsContext pageSectionContext='llmChatPopup'>
      <div className="relative flex justify-between bg-grey-100 px-5 py-2">
        <div className="mt-1 mr-[5px] flex flex-row flex-wrap items-baseline gap-x-2.5 gap-y-[5px] type-body2 type-comment font-semibold">
          {title}
          <LWTooltip title="LLM chat is under development. Reviewing user conversations helps with product decisions.">
            <div className="text-[0.9em] font-[350] text-error-main italic">
              Warning! Conversation may be viewed by the LW dev team
            </div>
          </LWTooltip>
        </div>
        <div className="flex flex-row items-center justify-end">
          <ForumIcon icon={expanded ? "FullscreenExit" : "Fullscreen"} className={ICON_CLASSES} onClick={toggleExpanded} />
          <CloseIcon className={ICON_CLASSES} onClick={handleClose} />
        </div>
      </div>
      <div className="px-5 pt-2 pb-3">
        <LanguageModelChat />
      </div>
    </AnalyticsContext>
  </Card>
}

export default PopupLanguageModelChat;


