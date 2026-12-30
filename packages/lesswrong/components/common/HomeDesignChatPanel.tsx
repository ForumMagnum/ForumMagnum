'use client';
import { useForumType } from '@/components/hooks/useForumType';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, DynamicToolUIPart, UIMessage } from 'ai';
import { useHomeDesignChat } from './HomeDesignChatContext';
import { wrapBodyInSrcdoc } from './SandboxedHomePageSrcdoc';
import classNames from 'classnames';
import CopyToClipboard from 'react-copy-to-clipboard';
import CopyIcon from '@/lib/vendor/@material-ui/icons/src/FileCopy';
import HistoryIcon from '@/lib/vendor/@material-ui/icons/src/History';
import CheckCircleOutlineIcon from '@/lib/vendor/@material-ui/icons/src/CheckCircleOutline';
import KeyboardArrowDownIcon from '@/lib/vendor/@material-ui/icons/src/KeyboardArrowDown';
import KeyboardArrowRightIcon from '@/lib/vendor/@material-ui/icons/src/KeyboardArrowRight';
import { useMessages } from './withMessages';
import { useCurrentUser } from './withUser';
import PublishDesignDialog from './PublishDesignDialog';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import { useApolloClient } from '@apollo/client/react';
import moment from 'moment';
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import Loading from '../vulcan-core/Loading';
import { HOME_DESIGN_DEFAULT_BUILT_IN_VALUE, HOME_DESIGN_DEFAULT_CLASSIC_VALUE, HOME_DESIGN_DEFAULT_PUBLIC_ID_COOKIE } from '@/lib/cookies/cookies';
import { commentGetPageUrlFromIds } from '@/lib/collections/comments/helpers';
import { canPublishHomeDesign, MARKETPLACE_POST_ID } from '@/lib/collections/homePageDesigns/constants';
import { useNavigate } from '@/lib/routeUtil';
import { getSiteUrl } from '@/lib/vulcan-lib/utils';
import CommentIcon from '@/lib/vendor/@material-ui/icons/src/ModeComment';

// allowNonThemeColors

const myHomePageDesignSummariesQuery = gql(`
  query MyHomePageDesignSummaries {
    myHomePageDesignSummaries {
      publicId
      title
      createdAt
    }
  }
`);

const homePageDesignByPublicIdFullQuery = gql(`
  query HomePageDesignByPublicIdFull($publicId: String!) {
    homePageDesignByPublicId(publicId: $publicId) {
      _id
      publicId
      html
      title
      source
      conversationHistory
    }
  }
`);

const marketplaceHomePageDesignsQuery = gql(`
  query MarketplaceHomePageDesigns {
    marketplaceHomePageDesigns {
      publicId
      title
      html
      verified
      commentId
      commentBaseScore
    }
  }
`);

type PanelTab = 'chat' | 'marketplace';

function buildSyntheticDesignMessages(
  userText: string,
  assistantText: string,
  html: string,
  resultPublicId: string | null,
): { messages: UIMessage[]; toolCallId: string } {
  const toolCallId = crypto.randomUUID();
  return {
    toolCallId,
    messages: [
      {
        id: crypto.randomUUID(),
        role: 'user' as const,
        parts: [{ type: 'text' as const, text: userText }],
      },
      {
        id: crypto.randomUUID(),
        role: 'assistant' as const,
        parts: [
          { type: 'text' as const, text: assistantText },
          {
            type: 'tool-submitHomePageDesign' as const,
            toolCallId,
            state: 'output-available' as const,
            input: { html },
            output: { publicId: resultPublicId },
          },
        ],
      },
    ],
  };
}

function getMarketplaceCommentUrl(commentId: string): string {
  return commentGetPageUrlFromIds({ postId: MARKETPLACE_POST_ID, commentId });
}

const TAB_CLASSES = "mr-3.5 cursor-pointer border-t-0 border-r-0 border-b-2 border-l-0 bg-transparent px-0 py-1.5 font-[family-name:'gill-sans-nova','Gill_Sans','Helvetica_Neue',sans-serif] text-[10px] font-bold tracking-[0.14em] uppercase hover:text-[#171411]";
const MESSAGE_CARD_CLASSES = "border-t border-[rgba(23,20,17,0.12)] pt-3";
const ITEM_TITLE_CLASSES = "truncate text-[13px] font-medium text-normal";
const MARKETPLACE_ACTION_BUTTON_CLASSES = "w-full cursor-pointer border border-[rgba(23,20,17,0.2)] bg-transparent px-3 py-[9px] text-left font-[family-name:'gill-sans-nova','Gill_Sans','Helvetica_Neue',sans-serif] text-[10px] font-bold tracking-[0.12em] text-[#4c433d] uppercase hover:border-[rgba(23,20,17,0.34)] hover:bg-[rgba(255,255,255,0.35)] hover:text-[#171411]";
const MARKETPLACE_ITEM_CLASSES = "flex cursor-pointer items-center justify-between border-b border-grey-alpha/10 px-4 py-2.5 hover:bg-panel-hover-highlight-grey";
const MARKETPLACE_ITEM_LEFT_CLASSES = "flex min-w-0 flex-1 items-center gap-2";
const MARKETPLACE_ITEM_ACTIONS_CLASSES = "ml-2 flex shrink-0 items-center gap-2.5";
const COMMENT_LINK_CLASSES = "-m-1 p-1 text-grey-alpha/25 hover:text-grey-alpha/50 hover:opacity-100 [&_svg]:align-middle [&_svg]:text-[17px]";
const KARMA_SCORE_CLASSES = "ml-2 shrink-0 text-[12px] text-grey-600";

const HomeDesignChatPanel = () => {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();
  const { isOpen, setIsOpen, applyDesign, useDefaultDesign, setUseDefaultDesign, publicId, setPublicId } = useHomeDesignChat();
  const { flash } = useMessages();
  const [cookies, setCookie] = useCookiesWithConsent([HOME_DESIGN_DEFAULT_PUBLIC_ID_COOKIE]);
  const client = useApolloClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const appliedToolCallIds = useRef(new Set<string>());
  const [input, setInput] = useState('');
  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [activeTab, setActiveTab] = useState<PanelTab>('chat');
  const [showUnverified, setShowUnverified] = useState(false);
  const navigate = useNavigate();
  const historyAnchorRef = useRef<HTMLDivElement>(null);
  const defaultPublicIdCookie = typeof cookies[HOME_DESIGN_DEFAULT_PUBLIC_ID_COOKIE] === 'string'
    ? cookies[HOME_DESIGN_DEFAULT_PUBLIC_ID_COOKIE]
    : null;

  // Fetch conversation summaries when the panel is open
  const { data: summariesData } = useQuery(myHomePageDesignSummariesQuery, {
    skip: !isOpen,
  });
  const summaries = summariesData?.myHomePageDesignSummaries ?? [];

  // Fetch marketplace designs when the marketplace tab is active
  const { data: marketplaceData, loading: marketplaceLoading } = useQuery(marketplaceHomePageDesignsQuery, {
    skip: !isOpen || activeTab !== 'marketplace',
  });
  const allMarketplaceDesigns = marketplaceData?.marketplaceHomePageDesigns ?? [];
  const verifiedDesigns = allMarketplaceDesigns.filter(d => d.verified);
  const unverifiedDesigns = allMarketplaceDesigns.filter(d => !d.verified);

  // Use a ref so the transport's body function always reads the latest value
  const publicIdRef = useRef<string | null>(publicId);
  publicIdRef.current = publicId;

  const transport = useMemo(() => new DefaultChatTransport({
    api: '/api/homeDesignChat',
    body: () => ({ publicId: publicIdRef.current }),
  }), []);

  const { messages, sendMessage, setMessages, status } = useChat({
    transport,
    onError: (error) => {
      flash({ messageString: error.message || 'Something went wrong.' });
    },
  });

  const isLoading = status === 'streaming' || status === 'submitted';

  // Watch for tool invocations and apply designs
  useEffect(() => {
    for (const message of messages) {
      if (message.role !== 'assistant') continue;
      for (const part of message.parts) {
        if (
          part.type === 'tool-submitHomePageDesign' &&
          'state' in part &&
          part.state === 'output-available' &&
          !appliedToolCallIds.current.has(part.toolCallId)
        ) {
          appliedToolCallIds.current.add(part.toolCallId);
          const bodyContent = (part.input as { html: string }).html;
          const origin = window.location.origin;
          applyDesign(wrapBodyInSrcdoc(bodyContent, { origin }));

          // Read publicId from the tool result (set server-side)
          const toolOutput = part.output as { publicId?: string } | undefined;
          if (toolOutput?.publicId) {
            setPublicId(toolOutput.publicId);
          }
        }
      }
    }
  }, [messages, applyDesign, setPublicId]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Close history dropdown on click outside
  useEffect(() => {
    if (!showHistory) return;
    function handleClickOutside(e: MouseEvent) {
      if (historyAnchorRef.current && !historyAnchorRef.current.contains(e.target as Node)) {
        setShowHistory(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showHistory]);

  const handleClose = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete('openCustomize');
    navigate(`${url.pathname}${url.search}${url.hash}`, { replace: true });
    setIsOpen(false);
  }, [navigate, setIsOpen]);

  const handleSubmit = useCallback((e: React.SyntheticEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    void sendMessage({ text: input });
    setInput('');
  }, [input, isLoading, sendMessage]);

  const handleComposerKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!input.trim() || isLoading) return;
      void sendMessage({ text: input });
      setInput('');
    }
  }, [input, isLoading, sendMessage]);

  const handleHistoryItemHover = useCallback((itemPublicId: string) => {
    void client.query({
      query: homePageDesignByPublicIdFullQuery,
      variables: { publicId: itemPublicId },
      fetchPolicy: 'cache-first',
    });
  }, [client]);

  // Load a previous conversation
  const handleLoadConversation = useCallback(async (itemPublicId: string) => {
    const { data } = await client.query({
      query: homePageDesignByPublicIdFullQuery,
      variables: { publicId: itemPublicId },
      fetchPolicy: 'cache-first',
    });
    const design = data?.homePageDesignByPublicId;
    if (!design) return;

    let history = design.conversationHistory as UIMessage[] | null;

    // For external designs, synthesize a conversation so the user can
    // see context and continue chatting from here.
    if (design.source === 'external' && (!history || history.length === 0)) {
      const synthetic = buildSyntheticDesignMessages(
        '[Original prompt sent to external agent]',
        `This design ("${design.title}") was created by an external agent. You can ask me to modify it.`,
        design.html,
        design.publicId,
      );
      appliedToolCallIds.current.add(synthetic.toolCallId);
      history = synthetic.messages;
    }

    setMessages(history ?? []);
    appliedToolCallIds.current.clear();
    setPublicId(design.publicId);
    applyDesign(wrapBodyInSrcdoc(design.html, { origin: window.location.origin }));
    setShowHistory(false);
    setActiveTab('chat');
  }, [client, setMessages, setPublicId, applyDesign]);

  // Start a fresh conversation
  const handleNewConversation = useCallback(() => {
    setMessages([]);
    appliedToolCallIds.current.clear();
    setPublicId(null);
    applyDesign(null);
    setShowHistory(false);
  }, [setMessages, setPublicId, applyDesign]);

  // Apply a marketplace design while leaving the marketplace visible
  const handleApplyMarketplaceDesign = useCallback((design: { publicId: string; title: string; html: string }) => {
    const synthetic = buildSyntheticDesignMessages(
      `[Applied marketplace design: "${design.title}"]`,
      `I've applied the "${design.title}" design from the marketplace. You can ask me to modify it.`,
      design.html,
      design.publicId,
    );
    appliedToolCallIds.current.add(synthetic.toolCallId);
    setMessages(synthetic.messages);
    // Don't set publicId — modifications will create a new design under the user's ownership
    setPublicId(null);
    applyDesign(wrapBodyInSrcdoc(design.html, { origin: window.location.origin }));
  }, [setMessages, setPublicId, applyDesign]);

  const handleRevertToBuiltInDefault = useCallback(() => {
    setCookie(HOME_DESIGN_DEFAULT_PUBLIC_ID_COOKIE, HOME_DESIGN_DEFAULT_CLASSIC_VALUE, {
      path: '/',
      expires: moment().add(2, 'years').toDate(),
    });
    setPublicId(null);
    applyDesign(null);
    setUseDefaultDesign(false);
    setIsOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.delete('theme');
    url.searchParams.delete('classicHome');
    window.location.assign(`${url.pathname}${url.search}${url.hash}`);
  }, [setCookie, setPublicId, applyDesign, setUseDefaultDesign, setIsOpen]);

  const handleSetBuiltInThemeAsDefault = useCallback(() => {
    setCookie(HOME_DESIGN_DEFAULT_PUBLIC_ID_COOKIE, HOME_DESIGN_DEFAULT_BUILT_IN_VALUE, {
      path: '/',
      expires: moment().add(2, 'years').toDate(),
    });
    const url = new URL(window.location.href);
    url.searchParams.delete('theme');
    url.searchParams.delete('classicHome');
    window.location.assign(`${url.pathname}${url.search}${url.hash}`);
  }, [setCookie]);

  if (!isOpen) return null;

  const lastAppliedToolCallId = messages
    .flatMap(msg => msg.parts)
    .findLast((part): part is DynamicToolUIPart => part.type === 'tool-submitHomePageDesign' && part.state === 'output-available')?.toolCallId ?? null;

  const lastMsg = messages[messages.length - 1];
  const showTypingIndicator = isLoading && !(lastMsg?.role === 'assistant' && lastMsg.parts.some(
    p => (p.type === 'text' && p.text.trim()) || p.type.startsWith('tool-')
  ));

  return (
    <aside className="z-2147483001 flex h-full w-[clamp(360px,30vw,470px)] min-w-0 shrink-0 flex-col overflow-hidden border-l border-l-[rgba(23,20,17,0.18)] bg-default scheme-light shadow-[inset_1px_0_0_rgba(255,255,255,0.35)] max-lg:h-[min(48dvh,460px)] max-lg:w-full max-lg:border-t max-lg:border-l-0 max-lg:border-t-[rgba(23,20,17,0.18)]">
      <div className="shrink-0 border-b border-[rgba(23,20,17,0.18)] px-5 pt-4 pb-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex gap-1">
              <button
                className={classNames(
                  TAB_CLASSES,
                  activeTab === 'chat' ? "border-b-[#8f1d12] text-[#171411]" : "border-transparent text-[#85776c]",
                )}
                onClick={() => setActiveTab('chat')}
              >
                Chat
              </button>
              <button
                className={classNames(
                  TAB_CLASSES,
                  activeTab === 'marketplace' ? "border-b-[#8f1d12] text-[#171411]" : "border-transparent text-[#85776c]",
                )}
                onClick={() => setActiveTab('marketplace')}
              >
                Marketplace
              </button>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <div ref={historyAnchorRef} className="relative">
              <button
                className="flex cursor-pointer items-center border-none bg-transparent p-1 text-grey-400 hover:text-normal"
                onClick={() => setShowHistory(prev => !prev)}
                title="Conversation history"
              >
                <HistoryIcon className="text-[20px]" />
              </button>
              {showHistory && (
                <div className="absolute top-full right-0 z-10 mt-1 max-h-[360px] w-[300px] overflow-y-auto rounded-[8px] border border-grey-alpha/20 bg-panel-default shadow-[0_4px_16px_--alpha(var(--lw-color-grey-alpha)/15%)]">
                  <div className="flex cursor-pointer items-center gap-1.5 border-b border-grey-alpha/20 px-3.5 py-2.5 text-[13px] font-medium text-primary-main hover:bg-panel-hover-highlight-grey" onClick={handleNewConversation}>
                    + New conversation
                  </div>
                  {summaries.length === 0 ? (
                    <div className="px-3.5 py-4 text-center text-[13px] text-grey-600">No previous conversations</div>
                  ) : (
                    summaries.map((summary) => (
                      <div
                        key={summary.publicId}
                        className={classNames(
                          "flex cursor-pointer flex-col gap-0.5 border-b border-grey-alpha/10 px-3.5 py-2.5 last:border-b-0 hover:bg-panel-hover-highlight-grey",
                          summary.publicId === publicId && "bg-panel-hover-highlight-grey",
                        )}
                        onClick={() => void handleLoadConversation(summary.publicId)}
                        onMouseEnter={() => handleHistoryItemHover(summary.publicId)}
                      >
                        <span className={ITEM_TITLE_CLASSES}>{summary.title}</span>
                        <span className="text-[11px] text-grey-600">
                          {moment(new Date(summary.createdAt)).fromNow()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
            <button className="shrink-0 cursor-pointer border border-[rgba(23,20,17,0.28)] bg-transparent px-2.5 py-[7px] font-[family-name:'gill-sans-nova','Gill_Sans','Helvetica_Neue',sans-serif] text-[10px] font-bold tracking-[0.16em] text-[#4c433d] uppercase hover:border-[rgba(23,20,17,0.42)] hover:text-[#171411]" onClick={handleClose}>&times;</button>
          </div>
        </div>
      </div>

      {activeTab === 'chat' && (
        <>
          <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto px-5 pt-0 pb-[18px]">
            {messages.length === 0 && (
              <div className="flex flex-1 flex-col justify-center px-0 pt-[22px] pb-3.5 text-[#4c433d]">
                <div className="max-w-80 font-[family-name:ETBookRoman,warnock-pro,'Iowan_Old_Style',Georgia,serif] text-[29px] leading-[0.98] text-[#171411]">Describe your ideal LessWrong home page.</div>
                <div className="mt-3 max-w-[340px] font-[family-name:warnock-pro,'Iowan_Old_Style',Georgia,serif] text-[15px] leading-[1.45] text-[#4c433d]">
                  Try: "Make it look like Hacker News" or "Newspaper front page layout" or "Dark mode with cards"
                </div>
                <div className="mt-4 font-[family-name:'gill-sans-nova','Gill_Sans','Helvetica_Neue',sans-serif] text-[10px] tracking-[0.06em] text-[#85776c] [&_a]:text-[#8f1d12] [&_a]:no-underline">
                  Or, bring your own agent: give them a link to <a href="/api/homeDesigns/SKILL.md" target="_blank" rel="noopener noreferrer">this skill</a>
                  <CopyToClipboard
                    text={`${getSiteUrl(forumType)}api/homeDesigns/SKILL.md`}
                    onCopy={() => flash({ messageString: "Skill URL copied!" })}
                  >
                    <CopyIcon className="ml-1 cursor-pointer align-middle text-[12px] text-[#85776c] hover:text-[#171411]" />
                  </CopyToClipboard>
                  {' '}to get started.
                </div>
              </div>
            )}
            {messages.map((message) => (
              <div key={message.id}>
                {message.parts.map((part, i) => {
                  if (part.type === 'text' && part.text.trim()) {
                    const showPendingHint = message.role === 'assistant' && message.id === lastMsg?.id && showTypingIndicator;
                    return (
                      <article
                        key={`${message.id}-${i}`}
                        className={classNames(
                          MESSAGE_CARD_CLASSES,
                          message.role === 'user' && "ml-7",
                          message.role === 'assistant' && "mr-[18px]",
                        )}
                      >
                        <div className={classNames(
                          "font-[family-name:warnock-pro,'Iowan_Old_Style',Georgia,serif] text-[15px] leading-[1.45] whitespace-pre-wrap text-[#171411]",
                          showPendingHint && "flex flex-wrap items-baseline gap-2.5",
                        )}>
                          <span>{part.text}</span>
                          {showPendingHint && (
                            <span className="font-[family-name:'gill-sans-nova','Gill_Sans','Helvetica_Neue',sans-serif] text-[10px] whitespace-normal text-[#85776c]">This may take 1-3 minutes.</span>
                          )}
                        </div>
                      </article>
                    );
                  }
                  if (part.type === 'tool-submitHomePageDesign') {
                    const isApplied = part.state === 'output-available';
                    const toolOutput = part.output as { publicId?: string } | undefined;
                    const toolPublicId = toolOutput?.publicId ?? null;
                    const isDefaultDesign = !!toolPublicId && toolPublicId === defaultPublicIdCookie;
                    return (
                      <article
                        key={`${message.id}-${i}`}
                        className={classNames(MESSAGE_CARD_CLASSES, "mr-[18px]")}
                      >
                        <div className="mt-1.5 flex flex-wrap items-center gap-2.5 px-0 py-1 font-[family-name:'gill-sans-nova','Gill_Sans','Helvetica_Neue',sans-serif] text-[10px] tracking-[0.16em] text-primary-main uppercase">
                          {isApplied ? 'Design applied.' : 'Applying design...'}
                          {!isApplied && (
                            <span className="text-[9px] tracking-[0.06em] text-[#85776c] normal-case">
                              This may take 1-3 minutes.
                            </span>
                          )}
                          {isApplied && toolPublicId && (
                            <button
                              type="button"
                              className="cursor-pointer border border-[rgba(23,20,17,0.22)] bg-transparent px-2 py-1 font-[family-name:'gill-sans-nova','Gill_Sans','Helvetica_Neue',sans-serif] text-[9px] font-bold tracking-[0.14em] text-[#4c433d] uppercase hover:border-[rgba(23,20,17,0.42)] hover:text-[#171411] disabled:cursor-default disabled:border-[rgba(23,20,17,0.14)] disabled:text-[#8a7d72]"
                              disabled={isDefaultDesign}
                              onClick={() => {
                                setCookie(HOME_DESIGN_DEFAULT_PUBLIC_ID_COOKIE, toolPublicId, {
                                  path: '/',
                                  expires: moment().add(2, 'years').toDate(),
                                });
                              }}
                            >
                              {isDefaultDesign ? 'Default set' : 'Set this as my default'}
                            </button>
                          )}
                        </div>
                        {isApplied && publicId && part.toolCallId === lastAppliedToolCallId &&
                          canPublishHomeDesign(currentUser) && (
                          <button
                            className="mt-2 cursor-pointer border border-[rgba(95,155,101,0.45)] bg-[rgba(95,155,101,0.08)] px-3 py-[7px] font-[family-name:'gill-sans-nova','Gill_Sans','Helvetica_Neue',sans-serif] text-[10px] font-bold tracking-[0.15em] text-[#37623b] uppercase hover:bg-[rgba(95,155,101,0.14)]"
                            onClick={() => setShowPublishDialog(true)}
                          >
                            Publish to marketplace
                          </button>
                        )}
                      </article>
                    );
                  }
                  return null;
                })}
              </div>
            ))}
            {showTypingIndicator && (
              <div className="pt-2.5">
                <div className="flex gap-1 px-0 pt-2.5 pb-0 [&_span]:size-1.5 [&_span]:animate-[chatTypingDot_1.2s_infinite] [&_span]:rounded-full [&_span]:bg-[#8f1d12] [&_span:nth-child(2)]:[animation-delay:0.2s] [&_span:nth-child(3)]:[animation-delay:0.4s]">
                  <span /><span /><span />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-2.5 border-t border-[rgba(23,20,17,0.18)] px-5 pt-3.5 pb-[18px]" onSubmit={handleSubmit}>
            <textarea
              className="min-h-[92px] flex-1 resize-none border border-[rgba(23,20,17,0.22)] bg-[rgba(255,255,255,0.22)] px-3 py-2.5 font-[family-name:warnock-pro,'Iowan_Old_Style',Georgia,serif] text-[15px] leading-[1.45] text-[#171411] outline-none focus:border focus:border-[rgba(95,155,101,0.55)]"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleComposerKeyDown}
              placeholder="Describe your home page..."
              disabled={isLoading}
              rows={4}
            />
            <div className="flex flex-col items-center gap-1.5">
              <div className="font-[family-name:'gill-sans-nova','Gill_Sans','Helvetica_Neue',sans-serif] text-[9px] tracking-[0.12em] text-[#85776c]">
                {canPublishHomeDesign(currentUser) ? 'Sonnet 4.6' : 'Flash 3.0'}
              </div>
              <button
                type="submit"
                className="shrink-0 cursor-pointer border border-[rgba(95,155,101,0.5)] bg-[rgba(95,155,101,0.1)] px-3.5 py-2.5 font-[family-name:'gill-sans-nova','Gill_Sans','Helvetica_Neue',sans-serif] text-[10px] font-bold tracking-[0.18em] text-[#37623b] uppercase hover:bg-[rgba(95,155,101,0.16)] disabled:cursor-default disabled:opacity-50"
                disabled={isLoading || !input.trim()}
              >
                {isLoading ? '...' : 'Send'}
              </button>
            </div>
          </form>
        </>
      )}

      {activeTab === 'marketplace' && (
        <div className="flex-1 overflow-y-auto px-0 py-2">
          <div className="grid gap-2 border-b border-grey-alpha/10 px-4 pt-0 pb-3">
            <button
              type="button"
              className={MARKETPLACE_ACTION_BUTTON_CLASSES}
              onClick={handleRevertToBuiltInDefault}
            >
              Go back to normal LessWrong
            </button>
            <button
              type="button"
              className={MARKETPLACE_ACTION_BUTTON_CLASSES}
              onClick={handleSetBuiltInThemeAsDefault}
            >
              Set current built-in theme as default
            </button>
          </div>
          {marketplaceLoading ? (
            <div className="mt-8 text-center">
              <Loading />
            </div>
          ) : allMarketplaceDesigns.length === 0 ? (
            <div className="px-4 py-8 text-center text-[13px] text-grey-600">No published designs yet</div>
          ) : (
            <>
              {verifiedDesigns.map((design) => (
                <div
                  key={design.publicId}
                  className={MARKETPLACE_ITEM_CLASSES}
                  onClick={() => handleApplyMarketplaceDesign(design)}
                >
                  <div className={MARKETPLACE_ITEM_LEFT_CLASSES}>
                    <CheckCircleOutlineIcon className="shrink-0 text-[16px] text-primary-main" />
                    <span className={ITEM_TITLE_CLASSES}>{design.title}</span>
                  </div>
                  <div className={MARKETPLACE_ITEM_ACTIONS_CLASSES}>
                    <span className={KARMA_SCORE_CLASSES}>{design.commentBaseScore}</span>
                    {design.commentId && (
                      <a
                        href={getMarketplaceCommentUrl(design.commentId)}
                        className={COMMENT_LINK_CLASSES}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <CommentIcon />
                      </a>
                    )}
                  </div>
                </div>
              ))}
              {unverifiedDesigns.length > 0 && (
                <>
                  <div
                    className="flex cursor-pointer items-center gap-1 border-t border-grey-alpha/10 px-4 py-2 text-[12px] font-medium text-grey-600 hover:text-normal"
                    onClick={() => setShowUnverified(prev => !prev)}
                  >
                    {showUnverified
                      ? <KeyboardArrowDownIcon className="text-[16px]" />
                      : <KeyboardArrowRightIcon className="text-[16px]" />
                    }
                    Unverified ({unverifiedDesigns.length})
                  </div>
                  {showUnverified && unverifiedDesigns.map((design) => (
                    <div
                      key={design.publicId}
                      className={MARKETPLACE_ITEM_CLASSES}
                      onClick={() => handleApplyMarketplaceDesign(design)}
                    >
                      <div className={MARKETPLACE_ITEM_LEFT_CLASSES}>
                        <span className={ITEM_TITLE_CLASSES}>{design.title}</span>
                      </div>
                      <div className={MARKETPLACE_ITEM_ACTIONS_CLASSES}>
                        <span className={KARMA_SCORE_CLASSES}>{design.commentBaseScore}</span>
                        {design.commentId && (
                          <a
                            href={getMarketplaceCommentUrl(design.commentId)}
                            className={COMMENT_LINK_CLASSES}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <CommentIcon />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      )}
      {showPublishDialog && publicId && (
        <PublishDesignDialog
          publicId={publicId}
          onClose={() => setShowPublishDialog(false)}
        />
      )}
    </aside>
  );
};

export default HomeDesignChatPanel;
