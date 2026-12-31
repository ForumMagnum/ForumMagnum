import React from 'react';
import LWTooltip from "../common/LWTooltip";
import ForumIcon from "../common/ForumIcon";
import { LanguageModelChat } from './LanguageModelChat';
import { useLlmChat } from './LlmChatWrapper';

const PLACEHOLDER_TITLE = "LLM Chat: New Conversation"

const SidebarLanguageModelChat = ({onClose}: {
  onClose: () => void,
}) => {
  const { currentConversation } = useLlmChat();

  const title = currentConversation?.title ?? PLACEHOLDER_TITLE;

  return <div className="sticky top-0 flex h-screen w-llm-chat-sidebar min-w-llm-chat-sidebar flex-col border-l border-grey-300 bg-panel-default max-lg:hidden">
    <div className="relative flex shrink-0 justify-between bg-grey-100 px-5 py-2">
      <div className="mt-1 mr-[5px] flex flex-row flex-wrap items-baseline gap-x-2.5 gap-y-[5px] type-body2 font-semibold">
        {title}
        <LWTooltip title="LLM chat is under development. Reviewing user conversations helps with product decisions.">
          <div className="text-[0.9em] font-[350] text-error-main italic">
            Warning! Conversation may be viewed by the LW dev team
          </div>
        </LWTooltip>
      </div>
      <div className="flex flex-row items-center justify-end">
        <ForumIcon icon="Close" className="ml-0.5 h-5 cursor-pointer text-grey-400 hover:text-grey-600" onClick={onClose} />
      </div>
    </div>
    <div className="flex grow flex-col overflow-hidden px-5 pt-2 pb-3">
      <LanguageModelChat />
    </div>
  </div>
}

export default SidebarLanguageModelChat;
