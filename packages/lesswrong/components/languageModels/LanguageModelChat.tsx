import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import classNames from 'classnames';
import DeferRender from '../common/DeferRender';
import { useMessages } from '../common/withMessages';
import { useLocation } from "../../lib/routeUtil";
import { NewLlmMessage, useLlmChat } from './LlmChatWrapper';
import { getMarkdownItNoMathjax } from '@/lib/utils/markdownItPlugins';
import { randomId } from '@/lib/random';
import type { Editor } from 'ckeditor5';
import CKEditor from '@/lib/vendor/ckeditor5-react/ckeditor';
import { getCkCommentEditor } from '@/lib/wrapCkEditor';
import { mentionPluginConfiguration } from '@/lib/editor/mentionsConfig';
import { ckEditorPluginStyles } from '../editor/ckEditorStyles';
import { HIDE_LLM_CHAT_GUIDE_COOKIE } from '@/lib/cookies/cookies';
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { useEditorCommands } from '../editor/EditorCommandsContext';
import { useCurrentUser } from '../common/withUser';
import Button from '@/lib/vendor/@material-ui/core/src/Button/Button';
import Input from '@/lib/vendor/@material-ui/core/src/Input/Input';
import { PromptContextOptions, RAG_MODE_SET, RagModeType } from './schema';
import Select from '@/lib/vendor/@material-ui/core/src/Select';
import { useStyles } from '../hooks/useStyles';
import { Prompt, promptLibrary } from '@/lib/promptLibrary';
import ContentStyles from '../common/ContentStyles';
import { ContentItemBody } from '../contents/ContentItemBody';
import Row from '../common/Row';
import LWTooltip from '../common/LWTooltip';
import ForumIcon from '../common/ForumIcon';
import { MenuItem } from '../common/Menus';
import Loading from '../vulcan-core/Loading';
import { makeEditorConfig } from '../editor/editorConfigs';
import LexicalEditor from '../editor/LexicalEditor';
import { userIsAdmin } from '@/lib/vulcan-users/permissions';

const POST_SUGGESTIONS_BUTTON_CLASSES = "group/post-suggestions-button mb-1 w-full cursor-pointer self-start rounded-[4px] border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] px-2.5 py-1.5 text-[1.1rem] whitespace-nowrap opacity-80";
const CUSTOM_PROMPT_CONTAINER_CLASSES = "mb-1 w-full self-start rounded-[4px] border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] px-2.5 py-1.5 text-[1.1rem]";
const CUSTOM_PROMPT_HEADER_CLASSES = "flex cursor-pointer items-center justify-between opacity-80";

function getMessageHtml(message: LlmMessagesFragment | NewLlmMessage): string {
  const content = message.content ?? "";
  return 'isStreaming' in message
    ? getMarkdownItNoMathjax().render(content, { docId: randomId() })
    : content;
}

export const LLMChatMessage = ({message}: {
  message: LlmMessagesFragment | NewLlmMessage,
}) => {
  const { role } = message;
  const html = useMemo(() => getMessageHtml(message), [message]);

  return <ContentStyles contentType="llmChat">
    <ContentItemBody
      className={classNames(
        "rounded-[10px] p-5",
        role !== 'error' && role !== 'user' && "bg-grey-100",
        role === 'user' && "bg-grey-300",
        role === 'error' && "bg-error-light",
      )}
      dangerouslySetInnerHTML={{__html: html}}
    />
  </ContentStyles>
}

const LLMInputTextbox = ({onSubmit}: {
  onSubmit: (message: string) => void,
}) => {
  const ckEditorClasses = useStyles(ckEditorPluginStyles);
  const currentUser = useCurrentUser();
  const isAdmin = userIsAdmin(currentUser);
  const [currentMessage, setCurrentMessage] = useState('');
  const ckEditorRef = useRef<CKEditor<any> | null>(null);
  const editorRef = useRef<Editor | null>(null);

  // TODO: we probably want to come back to this and enable cloud services for image uploading
  const editorConfig = makeEditorConfig({
    root: {
      placeholder: 'Type here.  Ctrl/Cmd + Enter to submit to Claude 3.5. ',
    },
    mention: mentionPluginConfiguration,
  });

  const submitEditorContentAndClear = useCallback(() => {
    const currentEditorContent = isAdmin ? currentMessage : editorRef.current?.getData();
    currentEditorContent && void onSubmit(currentEditorContent);
    setCurrentMessage('');
  }, [currentMessage, isAdmin, onSubmit]);

  // We need to pipe through the `conversationId` and do all of this eventListener setup/teardown like this because
  // otherwise messages get submitted to whatever conversation was "current" when the editor was initially loaded
  // Running this useEffect whenever either the conversationId or onSubmit changes ensures we remove and re-attach a fresh event listener with the correct "targets"
  useEffect(() => {
    if (isAdmin) return;
    const currentEditorRefValue = ckEditorRef.current;

    const options = { capture: true };
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.keyCode === 13) {
        event.stopPropagation();
        event.preventDefault();
        submitEditorContentAndClear();
      }
    };
  
    const internalEditorRefInstance = (currentEditorRefValue as AnyBecauseHard).domContainer?.current;
    if (internalEditorRefInstance) {
      internalEditorRefInstance.addEventListener('keydown', handleKeyDown, options);
    }

    return () => {
      const internalEditorRefInstance = (currentEditorRefValue as AnyBecauseHard)?.domContainer?.current;
      if (internalEditorRefInstance) {
        internalEditorRefInstance.removeEventListener('keydown', handleKeyDown, options);
      }
    }
  }, [isAdmin, onSubmit, submitEditorContentAndClear]);

  const submitButton = <div className="flex justify-end pr-2 pb-2">
    <Button
      type='submit'
      id='llm-submit-button'
      className="ml-[5px] w-fit text-[16px] text-lw-tertiary-main hover:opacity-50"
      onClick={submitEditorContentAndClear}
    >
      Submit
    </Button>
  </div>;

  // TODO: styling and debouncing
  return <ContentStyles className="mt-5 mb-2.5 flex max-h-[40vh] shrink-0 grow-0 basis-auto flex-col overflow-hidden rounded-[4px] bg-panel-comment-node-even" contentType='comment'>
    <div
      className={classNames(
        ckEditorClasses.ckWrapper,
        "min-h-[60px] overflow-y-scroll pt-5 pl-5 text-[1rem] [&_.ck.ck-content]:min-h-[60px] [&_blockquote]:text-[1rem] [&_li]:text-[1rem]",
      )}
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
          event.stopPropagation();
          event.preventDefault();
          submitEditorContentAndClear();
        }
      }}
    >
      {isAdmin ? (
        <LexicalEditor
          data={currentMessage}
          placeholder="Type here.  Ctrl/Cmd + Enter to submit to Claude 3.5. "
          onChange={setCurrentMessage}
          onReady={() => {}}
          commentEditor
        />
      ) : (
        <CKEditor
          data={currentMessage}
          ref={ckEditorRef}
          editor={getCkCommentEditor()}
          isCollaborative={false}
          onChange={(_event, editor: Editor) => {
            // debouncedValidateEditor(editor.model.document)
            // If transitioning from empty to nonempty or nonempty to empty,
            // bypass throttling. These cases don't have the performance
            // implications that motivated having throttling in the first place,
            // and this prevents a timing bug with form-clearing on submit.
            setCurrentMessage(editor.getData());

            // if (!editor.data.model.hasContent(editor.model.document.getRoot('main'))) {
            //   throttledSetCkEditor.cancel();
            //   setCurrentMessage(editor.getData());
            // } else {
            //   throttledSetCkEditor(() => editor.getData())
            // }
          }}
          onReady={(editor) => {
            editorRef.current = editor;
          }}
          config={editorConfig}
        />
      )}
    </div>
    {submitButton}
  </ContentStyles>
}

const welcomeGuideHtml = [
  `<h1>Welcome to the LessWrong LLM Chat!</h1>`,
  `<ul><li>The LLM chat interface is currently hooked up to Claude Sonnet 3.5</li>`,
  `<li>LaTeX is supported both on input and output.`,
  `<li style="color: #bf360c;">The LessWrong team will read conversations to help us with product iteration during development.</li></ul>`,
  `<p><strong>Posts and comments may be loaded into the context window based on your <em>first message</em> (and based on the current post you are viewing).</strong></p>`,
].join('');

type CurrentPostContext = {
  currentPostId: string;
  postContext: Exclude<PromptContextOptions['postContext'], undefined>
} | {
  currentPostId?: undefined;
  postContext?: undefined;
};

function useCurrentPostContext(): CurrentPostContext {
  const { query, location } = useLocation();
  const { pathname } = location;
  const parsedPostId = pathname.match(/\/posts\/([^/]+)\/[^/]+/)?.[1];

  if (query.postId) {
    return {
      currentPostId: query.postId,
      postContext: 'post-editor'
    };
  }

  if (parsedPostId) {
    return {
      currentPostId: parsedPostId,
      postContext: 'post-page'
    };
  }

  return {};
}

const PostSuggestionsPromptInput = ({prompt}: {prompt: Prompt}) => {
  const [edit, setEdit] = useState(false);
  const [userFeedbackPrompt, setUserFeedbackPrompt] = useState(prompt.prompt);
  const { getLlmFeedbackCommand, cancelLlmFeedbackCommand, llmFeedbackCommandLoadingSourceId } = useEditorCommands();

  const handleSubmit = useCallback(async () => {
    if (getLlmFeedbackCommand) {
      await getLlmFeedbackCommand(userFeedbackPrompt, prompt.title);
    }
    setEdit(false);
  }, [getLlmFeedbackCommand, userFeedbackPrompt, prompt.title]);

  const handleCancel = useCallback(() => {
    if (cancelLlmFeedbackCommand) {
      cancelLlmFeedbackCommand();
    }
    setEdit(false);
  }, [cancelLlmFeedbackCommand]);

  if (!getLlmFeedbackCommand) {
    return <div className="mb-1 w-full cursor-default self-start rounded-[4px] border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] px-2.5 py-1.5 type-body2 text-[1.1rem] whitespace-nowrap opacity-30">
      <Row alignItems="center" gap={4}>
        <LWTooltip title="Enable collaborative editing to get AI suggestions" placement="left">
          {prompt.title}
        </LWTooltip>
      </Row>
    </div>
  }

  if (prompt.title === llmFeedbackCommandLoadingSourceId) {
    return <div className={classNames(POST_SUGGESTIONS_BUTTON_CLASSES, "type-body2")} onClick={handleCancel}>
      <Row alignItems="center" gap={4}>
        <LWTooltip title="Generating suggestions, click to cancel" placement="left">
          <Loading />
        </LWTooltip>
      </Row>
    </div>
  }

  return <div onClick={handleSubmit} className={classNames(POST_SUGGESTIONS_BUTTON_CLASSES, "type-body2")}>
    <Row alignItems="center" gap={4}>
      <LWTooltip title={prompt.description} placement="left">
        <div>{prompt.title}</div>
      </LWTooltip>
      {!edit && <LWTooltip title={edit ? "Cancel" : "Edit Prompt"} placement="right"> 
        <ForumIcon className="opacity-0 [--icon-size:16px] group-hover/post-suggestions-button:opacity-50" icon={edit ? "Clear" : "Edit"} onClick={() => setEdit(!edit)}/>
      </LWTooltip>}
    </Row>
    <div style={{display: edit ? "block" : "none"}}>
      <Input
        id="user-feedback-prompt-input"
        className="w-full rounded-[4px] type-body2!"
        type="text"
        placeholder="Prompt"
        value={userFeedbackPrompt}
        onChange={(e) => setUserFeedbackPrompt(e.target.value)}
        multiline
        disableUnderline
      />
    </div>
    {edit && <Button onClick={() => setEdit(false)}>Submit</Button>}
  </div>
}

const CustomPromptInput = () => {
  const [expanded, setExpanded] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const { getLlmFeedbackCommand, cancelLlmFeedbackCommand, llmFeedbackCommandLoadingSourceId } = useEditorCommands();

  const handleSubmit = useCallback(async () => {
    if (getLlmFeedbackCommand && customPrompt.trim()) {
      await getLlmFeedbackCommand(customPrompt, 'Custom Prompt');
      setCustomPrompt('');
      setExpanded(false);
    }
  }, [getLlmFeedbackCommand, customPrompt]);

  const handleCancel = useCallback(() => {
    if (cancelLlmFeedbackCommand) {
      cancelLlmFeedbackCommand();
    }
  }, [cancelLlmFeedbackCommand]);

  if (!getLlmFeedbackCommand) {
    return <div className={classNames(CUSTOM_PROMPT_CONTAINER_CLASSES, "cursor-default type-body2 opacity-30")}>
      <div className={CUSTOM_PROMPT_HEADER_CLASSES}>
        <LWTooltip title="Enable collaborative editing to get AI suggestions" placement="left">
          Custom Prompt
        </LWTooltip>
      </div>
    </div>
  }

  if (llmFeedbackCommandLoadingSourceId === 'Custom Prompt') {
    return <div className={classNames(CUSTOM_PROMPT_CONTAINER_CLASSES, "type-body2")}>
      <div className={CUSTOM_PROMPT_HEADER_CLASSES} onClick={handleCancel}>
        <LWTooltip title="Generating suggestions, click to cancel" placement="left">
          <Row alignItems="center" gap={4}>
            <Loading />
          </Row>
        </LWTooltip>
      </div>
    </div>
  }

  return <div className={classNames(CUSTOM_PROMPT_CONTAINER_CLASSES, "type-body2")}>
    <div className={CUSTOM_PROMPT_HEADER_CLASSES} onClick={() => setExpanded(!expanded)}>
      <Row alignItems="center" gap={4}>
        <div>Custom Prompt</div>
        <LWTooltip title={expanded ? "Collapse" : "Expand"} placement="right">
          <ForumIcon className="[--icon-size:16px]" icon={expanded ? "ExpandLess" : "ExpandMore"} />
        </LWTooltip>
      </Row>
    </div>
    {expanded && (
      <div>
        <Input
          id="custom-feedback-prompt-input"
          className="mt-2 w-full rounded-[4px] type-body2!"
          type="text"
          placeholder="Enter your custom prompt here..."
          value={customPrompt}
          onChange={(e) => setCustomPrompt(e.target.value)}
          multiline
          disableUnderline
        />
        <div className="flex justify-end pr-2 pb-2">
          <Button onClick={handleSubmit} disabled={!customPrompt.trim()}>
            Submit
          </Button>
        </div>
      </div>
    )}
  </div>
}

export const ChatInterface = () => {
  const { currentConversation, setCurrentConversation, archiveConversation, orderedConversations, submitMessage, currentConversationLoading, orderedConversationsLoading } = useLlmChat();

  const { currentPostId, postContext } = useCurrentPostContext();

  const [ragMode, setRagMode] = useState<RagModeType>('Auto');
  const { flash } = useMessages();

  const messagesRef = useRef<HTMLDivElement>(null);
  const lastMessageLengthRef = useRef(0);
  const previousMessagesLengthRef = useRef(0);

  // Scroll to bottom when new messages are added or the content of the last message grows due to streaming
  useEffect(() => {
    const messages = currentConversation?.messages ?? [];
    const currentMessagesLength = messages.length;

    const scrollToBottom = (behavior: 'auto' | 'smooth' = 'auto') => {
      if (messagesRef.current) {
        messagesRef.current.scrollTo({ 
          top: messagesRef.current.scrollHeight, 
          behavior 
        });
      }
    };

    const scrollToBottomIfNearBottom = () => {
      if (messagesRef.current) {
        const { scrollHeight, scrollTop, clientHeight } = messagesRef.current;
        const scrollThreshold = clientHeight * 0.2; // 20% of the visible area
        const isScrolledNearBottom = scrollHeight - scrollTop <= clientHeight + scrollThreshold;

        if (isScrolledNearBottom) {
          scrollToBottom('smooth');
        }
      }
    };

    // New message added
    if (currentMessagesLength > previousMessagesLengthRef.current) {
      scrollToBottom();
      previousMessagesLengthRef.current = currentMessagesLength;
    } 
    // Content of the last message changed (e.g., streaming)
    else if (messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      const currentLastMessageLength = lastMessage.content?.length ?? 0;

      if (currentLastMessageLength !== lastMessageLengthRef.current) {
        lastMessageLengthRef.current = currentLastMessageLength;
        
        // Delay scroll check slightly to allow for content update
        setTimeout(scrollToBottomIfNearBottom, 100);
      }
    }
  }, [currentConversation?.messages]);

  const [cookies, setCookies] = useCookiesWithConsent([HIDE_LLM_CHAT_GUIDE_COOKIE])
  const showGuide = cookies[HIDE_LLM_CHAT_GUIDE_COOKIE] !== "true";
  const setShowGuide = (show: boolean) => {
    setCookies(HIDE_LLM_CHAT_GUIDE_COOKIE, show ? "false" : "true")
  }

  const llmChatGuide = <ContentStyles contentType="llmChat" className="flex flex-col">
    <div 
      onClick={() => setShowGuide(!showGuide)} 
      className="mb-1 cursor-pointer self-end italic opacity-80"
    >
      {showGuide ? "Hide Guide" : "Show LLM Guide"}
    </div>
    {showGuide && <ContentItemBody
      className="rounded-[10px] bg-grey-100 p-5"
      dangerouslySetInnerHTML={{__html: welcomeGuideHtml}}
    />}
  </ContentStyles>

  const messagesForDisplay = <div className={classNames(
    "grow overflow-y-scroll",
    //the last child has margin bottom 0 (doesn't work)
    "*:last:mb-0",
  )} ref={messagesRef}>
    {llmChatGuide}
    {currentConversation?.messages.map((message, index) => (
      <LLMChatMessage key={index} message={message} />
    ))}
  </div>

  const exportHistoryToClipboard = () => {
    if (!currentConversation) return
    const conversationHistory = currentConversation.messages.filter(({role}) => role && ['user', 'assistant', 'user-context'].includes(role))
    const formattedChatHistory = conversationHistory.map(({role, content}) => role ? `<strong>${role.toUpperCase()}:</strong> ${content}` : content).join("\n")
    void navigator.clipboard.writeText(formattedChatHistory)
    flash('Chat history copied to clipboard')
  }

  const onSelect = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newSelection = event.target.value;
    const newSelectionId = newSelection === "New Conversation"
      ? undefined
      : newSelection;

    setCurrentConversation(newSelectionId);
  }

  const deleteConversation = (ev: React.MouseEvent, conversationId: string) => {
    // TODO: figure out if we need both of these or just one (i.e. to prevent selection of the menu item)
    ev.preventDefault();
    ev.stopPropagation();
    archiveConversation(conversationId);
  };

  const conversationSelect = <Select 
    onChange={onSelect} 
    value={currentConversation?._id ?? orderedConversations[0]?._id}
    disableUnderline
    // TODO: maybe really the styling of the options section should be flex display and flex grow stuff
    className="max-w-[250px]"
    renderValue={(conversationId: string) => orderedConversations.find(c => c._id === conversationId)?.title}
    >
      {
        orderedConversations.map(({ title, _id }, index) => (
          <MenuItem key={index} value={_id} className="z-[calc(--theme(--z-index-language-model-chat)+10)] flex items-center justify-between!">
            {title ?? "...Title Pending..."}
            <ForumIcon icon="Close" onClick={(ev: React.MouseEvent) => deleteConversation(ev, _id)} className="ml-2.5 w-4 cursor-pointer opacity-80" />
          </MenuItem>
      ))}
    </Select>;

    const ragModeSelect = <Select 
      onChange={(e) => setRagMode(e.target.value as RagModeType)}
      value={ragMode}
      disableUnderline
    >
      {RAG_MODE_SET.map((ragMode) => (
        <MenuItem key={ragMode} value={ragMode}>
          {ragMode}
        </MenuItem>
      ))}
    </Select>

  const options = <div className="ml-2.5 flex shrink-0 grow-0 basis-auto items-center">
    <LWTooltip title="Start a new conversation">
      <ForumIcon icon="Add" onClick={() => setCurrentConversation()} className="mr-2 cursor-pointer opacity-80" />
    </LWTooltip>
    <LWTooltip title={`Copy conversation to clipboard`}>
      <ForumIcon icon="Copy" onClick={exportHistoryToClipboard} className={classNames(
        "mr-2",
        currentConversation ? "cursor-pointer opacity-80" : "cursor-default opacity-30",
      )} />
    </LWTooltip>
    {orderedConversationsLoading ? <Loading /> : conversationSelect}
    {ragModeSelect}
  </div>
  const renderEditorFeedbackPrompts = !currentConversation?.messages?.length
  const editorFeedbackPrompts = <div>
    {renderEditorFeedbackPrompts && promptLibrary.editorFeedback.map((prompt: Prompt) => <PostSuggestionsPromptInput key={prompt.title} prompt={prompt} />)}
    {renderEditorFeedbackPrompts && <CustomPromptInput />}
  </div>

  const handleSubmit = useCallback(async (message: string) => {
    submitMessage({ query: message, ragMode, currentPostId, postContext });
  }, [currentPostId, postContext, submitMessage, ragMode]);

  return <div className="flex h-full flex-col px-2">
    {messagesForDisplay}
    {editorFeedbackPrompts}
    {currentConversationLoading && <Loading className="mt-2.5"/>}
    <LLMInputTextbox onSubmit={handleSubmit} />
    {options}
  </div>
}


// Wrapper component needed so we can use deferRender
export const LanguageModelChat = () => {
  return <DeferRender ssr={false}>
    <AnalyticsContext pageSectionContext='llmChat'>
      <div className="h-[calc(100vh_-_190px)]">
        <ChatInterface />
      </div>
    </AnalyticsContext>
  </DeferRender>;
}
