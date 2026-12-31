"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { AnalyticsContext } from "../../lib/analyticsEvents";
import classNames from 'classnames';
import { useCurrentUser } from '../common/withUser';
import { userIsAdmin } from '@/lib/vulcan-users/permissions.ts';
import { useLocation, useNavigate } from '@/lib/routeUtil';
import isEmpty from 'lodash/isEmpty';
import qs from 'qs';
import { Link } from '../../lib/reactRouterWrapper';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import Checkbox from "@/lib/vendor/@material-ui/core/src/Checkbox/Checkbox";
import Loading from "../vulcan-core/Loading";
import Error404 from "../common/Error404";
import LWTooltip from "../common/LWTooltip";
import FormatDate from "../common/FormatDate";
import UsersNameDisplay from "../users/UsersNameDisplay";
import SectionTitle from "../common/SectionTitle";
import { LLMChatMessage } from './LanguageModelChat';

const LlmConversationsViewingPageFragmentMultiQuery = gql(`
  query multiLlmConversationLlmConversationsViewingPageQuery($selector: LlmConversationSelector, $limit: Int, $enableTotal: Boolean) {
    llmConversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...LlmConversationsViewingPageFragment
      }
      totalCount
    }
  }
`);


const LlmConversationsWithMessagesFragmentQuery = gql(`
  query LlmConversationsViewingPage($documentId: String) {
    llmConversation(input: { selector: { documentId: $documentId } }) {
      result {
        ...LlmConversationsWithMessagesFragment
      }
    }
  }
`);

const CONVERSATION_VIEWER_CLASSES = "mt-12 h-[calc(100vh_-_162px)] w-[500px] overflow-y-scroll rounded-[5px] bg-grey-0";

const LlmConversationRow = ({conversation, currentConversationId, setCurrentConversationId}: {
  conversation: LlmConversationsViewingPageFragment
  currentConversationId?: string
  setCurrentConversationId: (conversationId: string) => void,
}) => {
  const isCurrentlySelected = currentConversationId === conversation._id;
  const { title, user, lastUpdatedAt, createdAt } = conversation;

  const conversationCharacterCount = conversation.totalCharacterCount ?? 0;
  const estimatedTokenCount = Math.round(conversationCharacterCount / 4.4);

  return <div className={classNames(
    "mb-[5px] flex w-[600px] cursor-pointer items-center justify-between rounded-[5px] p-2.5 hover:bg-grey-100",
    isCurrentlySelected ? "bg-grey-300" : "bg-grey-0",
  )}>
    <span className="flex items-center">
      <UsersNameDisplay user={user} className="mr-2.5 w-[90px] truncate type-comment text-[0.95rem] font-normal opacity-70" hideFollowButton />
      <span className="max-w-[375px] truncate text-[1.15rem] font-medium" onClick={()=>setCurrentConversationId(conversation._id)}>
        <Link to={`/admin/llmConversations?conversationId=${conversation._id}`}>{title}</Link>
      </span>
    </span>
    <span className="flex items-center">
      <LWTooltip title={`${conversationCharacterCount} characters`} placement='top'>
        <span className="mr-2.5 p-0.5 text-[0.9rem] font-normal italic opacity-70">{estimatedTokenCount}</span>
      </LWTooltip>
      <span className="p-0.5 text-[0.9rem] font-normal opacity-80"><FormatDate date={lastUpdatedAt ?? createdAt}/></span>
    </span>
  </div>
}


// Lists all conversations for admins to select from
const LlmConversationSelector = ({currentConversationId, setCurrentConversationId}: {
  currentConversationId?: string
  setCurrentConversationId: (conversationId: string) => void,
}) => {

  const [showDeleted, setShowDeleted] = useState(false);
  const [showAdmin, setShowAdmin] = useState(true);

  const { data, loading } = useQuery(LlmConversationsViewingPageFragmentMultiQuery, {
    variables: {
      selector: { llmConversationsAll: { showDeleted } },
      limit: 200,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const results = data?.llmConversations?.results;

  const filteredResults = results?.filter((conversation) => {
    if (!showAdmin && userIsAdmin(conversation.user)) {
      return false;
    }
    return true;
  });

  const navigate = useNavigate();
  const location = useLocation();
  const { query } = location;

  const updateConversationId = useCallback((conversationId: string) => {
    setCurrentConversationId(conversationId);
    const currentQuery = isEmpty(query) ? {} : query;
    const newQuery = { ...currentQuery, conversationId };
    navigate({...location.location, search: `?${qs.stringify(newQuery)}`})
  }, [query, location, navigate, setCurrentConversationId]);

  useEffect(() => {
    if (results) {
      const initialConversationId = query.conversationId ?? results[0]?._id;
      updateConversationId(initialConversationId);
    }
    //eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!results && loading) {
    return <Loading />
  }
  
  if (!results) {
    return <div>No conversations found</div>;
  }

  return <div className="mr-6">
    <div className="flex items-center gap-2.5">
      <span>Deleted <Checkbox checked={showDeleted} onChange={() => setShowDeleted(!showDeleted)} className="m-0"/></span>
      <span>Show admin <Checkbox checked={showAdmin} onChange={() => setShowAdmin(!showAdmin)} className="m-0"/></span>
    </div>
    <div className="h-[calc(100vh_-_162px)] overflow-y-scroll">
      {filteredResults && filteredResults.length > 0
        ? filteredResults.map((conversation, idx) => {
          return <LlmConversationRow
            key={idx} 
            conversation={conversation}
            currentConversationId={currentConversationId}
            setCurrentConversationId={updateConversationId}
           />;
        })
        : <div>No conversations found</div>
    }
  </div>
  </div>
}


const LlmConversationViewer = ({conversationId }: {
  conversationId?: string
}) => {
  const { loading, data } = useQuery(LlmConversationsWithMessagesFragmentQuery, {
    variables: { documentId: conversationId },
    skip: !conversationId,
  });
  const conversation = data?.llmConversation?.result;


  if (!conversationId) {
    return <div className={CONVERSATION_VIEWER_CLASSES}>
      No conversation selected
    </div>
  }

  if (!conversation && loading) {
    return <div className={CONVERSATION_VIEWER_CLASSES}>
      <Loading />
    </div>
  }

  if (!conversation) {
    throw new Error("No conversation with selectedId");
  }
  
  const { title, messages } = conversation;

  return <div className={CONVERSATION_VIEWER_CLASSES}>
    <SectionTitle title={title} titleClassName="ml-5" />
    {!messages?.length && <div>No messages in this conversation</div>}
    {messages?.length && messages.map((message, idx) => {
      return <LLMChatMessage key={idx} message={message} />
    })}
  </div> 
}


export const LlmConversationsViewingPage = () => {
  const currentUser = useCurrentUser();
  const [currentConversationId, setCurrentConversationId] = useState<string>();

  if (!userIsAdmin(currentUser)) {
    return <Error404 />
  }

  return <AnalyticsContext pageContext="llmConversationViewingPage">
    <div className="flex justify-start">
      <div className="ml-5 flex flex-row">
        <LlmConversationSelector
          currentConversationId={currentConversationId}
          setCurrentConversationId={setCurrentConversationId}
        />
        <LlmConversationViewer
          conversationId={currentConversationId}
        />
      </div>
  </div>
  </AnalyticsContext>
}


