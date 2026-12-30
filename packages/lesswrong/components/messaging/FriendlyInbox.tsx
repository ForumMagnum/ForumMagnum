import React, { useCallback, useEffect, useMemo, useState } from "react";
import classNames from "classnames";
import { conversationGetFriendlyTitle } from "../../lib/collections/conversations/helpers";
import { useDialog } from "../common/withDialog";
import type { InboxComponentProps } from "./InboxWrapper";
import { useMarkConversationRead } from "../hooks/useMarkConversationRead";
import { Link } from "../../lib/reactRouterWrapper";
import { useLocation, useNavigate } from "../../lib/routeUtil";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import NewConversationDialog from "./NewConversationDialog";
import ConversationTitleEditForm from "./ConversationTitleEditForm";
import FriendlyInboxNavigation from "./FriendlyInboxNavigation";
import ConversationContents from "./ConversationContents";
import ForumIcon from "../common/ForumIcon";
import EAButton from "../ea-forum/EAButton";
import { useQueryWithLoadMore } from "../hooks/useQueryWithLoadMore";
import Button from "@/lib/vendor/@material-ui/core/src/Button";
import { isFriendlyUI } from "@/themes/forumTheme";
import qs from "qs";
import SectionFooterCheckbox from "../form-components/SectionFooterCheckbox";
import ArchiveIcon from "@/lib/vendor/@material-ui/icons/src/Archive";
import LWTooltip from "../common/LWTooltip";
import { StatusCodeSetter } from "../next/StatusCodeSetter";

const ConversationsListWithReadStatusMultiQuery = gql(`
  query multiConversationFriendlyInboxQuery($selector: ConversationSelector, $limit: Int, $enableTotal: Boolean) {
    conversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...ConversationsListWithReadStatus
      }
      totalCount
    }
  }
`);

const ConversationsListWithReadStatusQuery = gql(`
  query FriendlyInbox($documentId: String) {
    conversation(input: { selector: { documentId: $documentId } }) {
      result {
        ...ConversationsListWithReadStatus
      }
    }
  }
`);

const MAX_WIDTH = 1100;

const COLUMN_HEADER_CLASSES = classNames(
  "flex items-center justify-between border-b border-grey-200 text-[1.4rem] font-semibold text-grey-1000",
  // IMO with the icons we have it looks more centered with 11px padding on the bottom
  "pt-3 pr-3 pb-[11px] pl-4",
);

const HEADER_TEXT_CLASSES = "line-clamp-1 flex-[1_0_0] max-sm:[-webkit-line-clamp:2]";
const ACTION_ICON_CLASSES = "cursor-pointer rounded-sm p-1 text-grey-600 [--icon-size:32px] hover:bg-panel-darken08";

const FriendlyInbox = ({currentUserId, conversationId, view = "userConversations", isModInbox = false, userCanViewModInbox = false, showArchive = false, isAdmin = false}: InboxComponentProps & { conversationId?: string; }) => {
  const { openDialog } = useDialog();
  const { query } = useLocation();
  const navigate = useNavigate();
  
  const [sendEmail, setSendEmail] = useState(true);

  isModInbox ||= query.isModInbox === "true";

  const userId = query.userId;

  const selectConversationCallback = useCallback(
    (conversationId: string | undefined) => {
      navigate(location => {
        const newQuery = { ...location.query };
        if (conversationId) {
          newQuery.conversation = conversationId;
        } else {
          delete newQuery.conversation;
        }
        const search = Object.keys(newQuery).length > 0 ? `?${qs.stringify(newQuery)}` : '';
        return { ...location, search };
      });
    },
    [navigate]
  );

  const openNewConversationDialog = useCallback(() => {
    openDialog({
      name: "NewConversationDialog",
      contents: ({onClose}) => <NewConversationDialog
        onClose={onClose}
        isModInbox={isModInbox}
      />
    });
  }, [isModInbox, openDialog]);

  const selectedView = isModInbox ? "moderatorConversations" : view;
  const selectorTerms = useMemo(() => ({
    userId: currentUserId,
    showArchive,
    ...((selectedView === "moderatorConversations" && userId) ? { userId } : {})
  }), [currentUserId, showArchive, userId, selectedView]);

  const initialLimit = 50;
  
  const {
    data: conversationsData,
    loading: conversationsLoading,
    refetch: refetchConversations,
    loadMoreProps,
    variables: conversationsVariables,
    client
  } = useQueryWithLoadMore(ConversationsListWithReadStatusMultiQuery, {
    variables: {
      selector: { [selectedView]: selectorTerms },
      limit: initialLimit,
      enableTotal: false,
    },
    itemsPerPage: 50,
  });

  const markConversationRead = useMarkConversationRead();

  const conversations = useMemo(() => conversationsData?.conversations?.results ?? [], [conversationsData?.conversations?.results]);

  // The conversationId need not appear in the sidebar (e.g. if it is a new conversation). If it does,
  // use the conversation from the list to load the title faster, if not, fetch it directly.
  const eagerSelectedConversation = useMemo(() => {
    return conversations?.find((c) => c._id === conversationId);
  }, [conversations, conversationId]);
  const { data } = useQuery(ConversationsListWithReadStatusQuery, {
    variables: { documentId: conversationId },
    skip: !conversationId,
  });
  const fetchedSelectedConversation = data?.conversation?.result;
  const selectedConversation = fetchedSelectedConversation || eagerSelectedConversation;

  const updateConversationCache = useCallback((conversationId: string) => {
    if (!conversationsData?.conversations) return;
    const needsUpdate = conversationsData?.conversations?.results?.some((conversation) => conversation._id === conversationId && conversation.hasUnreadMessages);
    if (!needsUpdate) return;

    client.cache.writeQuery({
      query: ConversationsListWithReadStatusMultiQuery,
      variables: conversationsVariables,
      data: {
        conversations: {
          ...conversationsData.conversations,
          results: conversationsData.conversations.results.map((conversation) => {
            if (conversation._id === conversationId && conversation.hasUnreadMessages) {
              return {
                ...conversation,
                hasUnreadMessages: false,
              };
            }
            return conversation;
          }),
        },
      },
    });
  }, [conversationsData, conversationsVariables, client?.cache]);

  const onOpenConversation = useCallback(async (conversationId: string) => {
    updateConversationCache(conversationId);
    await markConversationRead(conversationId);
  }, [markConversationRead, updateConversationCache]);

  useEffect(() => {
    if (fetchedSelectedConversation?._id) {
      void onOpenConversation(fetchedSelectedConversation._id);
    }
  }, [fetchedSelectedConversation?._id, onOpenConversation]);

  const openConversationOptions = () => {
    if (!selectedConversation) return;

    openDialog({
      name: "ConversationTitleEditForm",
      contents: ({onClose}) => <ConversationTitleEditForm
        onClose={onClose}
        conversation={selectedConversation}
      />
    });
  };

  const showModeratorLink = userCanViewModInbox && !isModInbox;

  const title = selectedConversation
    ? conversationGetFriendlyTitle(selectedConversation, currentUserId)
    : "No conversation selected";

  const ButtonComponent = isFriendlyUI() ? EAButton : Button;

  const modInboxQueryParam = `?${qs.stringify({ ...query, isModInbox: !isModInbox ? "true" : undefined })}`;
  const archiveQueryParam = `?${qs.stringify({ ...query, showArchive: !showArchive ? "true" : undefined })}`;

  return (
    <div className="z-single-column-section mx-auto flex h-full flex-col max-sm:h-auto max-sm:min-h-full max-sm:p-0">
      <StatusCodeSetter status={200} />
      {showModeratorLink && isFriendlyUI() && (
        <Link to={"/inbox" + modInboxQueryParam} className="w-fit pt-3 pr-3 pb-2 pl-4 type-body2 font-semibold text-lw-tertiary-main">
          Mod Inbox
        </Link>
      )}
      <div className={classNames(
        "flex min-h-0 flex-1 flex-row border border-grey-200 bg-page-active-area-background max-sm:border-none",
        // to simplify border radius
        "overflow-hidden",
      )}>
        <div
          className={classNames(
            "flex max-w-[360px] flex-[0_0_360px] flex-col border-r border-grey-200 max-md:max-w-[280px] max-md:flex-[0_0_280px] max-sm:max-w-full max-sm:flex-auto",
            conversationId && "max-sm:hidden",
          )}
        >
          <div className={COLUMN_HEADER_CLASSES}>
            <div className={HEADER_TEXT_CLASSES}>All messages</div>
            <SectionFooterCheckbox
              label={<ForumIcon className="mt-[5px] mr-1.5 -ml-3 h-4 text-grey-500" icon="Flag" />}
              value={isModInbox}
              onClick={() => navigate(location => ({ ...location, search: modInboxQueryParam }))}
              tooltip={isModInbox ? "Hide mod messages" : "Show mod messages"}
            />
            <SectionFooterCheckbox
              label={<ArchiveIcon className="mt-[5px] mr-1.5 -ml-2.5 h-4 text-grey-500" />}
              value={showArchive}
              onClick={() => navigate(location => ({ ...location, search: archiveQueryParam }))}
              tooltip={showArchive ? "Hide archived messages" : "Show archived messages"}
            />
            <LWTooltip title="Start a new conversation" className="h-8">
              <ForumIcon onClick={openNewConversationDialog} icon="PencilSquare" className={ACTION_ICON_CLASSES} />
            </LWTooltip>
          </div>
          <div className="h-full overflow-y-auto border-b border-grey-200">
            <FriendlyInboxNavigation
              conversationsResult={{
                results: conversations,
                loading: conversationsLoading,
                loadMoreProps,
              }}
              currentUserId={currentUserId}
              selectedConversationId={conversationId}
              setSelectedConversationId={selectConversationCallback}
            />
          </div>
        </div>
        <div
          className={classNames(
            "flex min-w-0 flex-auto flex-col max-sm:max-w-full",
            !conversationId && "max-sm:hidden",
          )}
        >
          {!!selectedConversation && (
            <>
              <div className={COLUMN_HEADER_CLASSES}>
                <div className={HEADER_TEXT_CLASSES}>{title}</div>
                {isAdmin && (
                  <SectionFooterCheckbox
                    label={<ForumIcon className="mt-[5px] mr-1.5 -ml-2.5 h-4 text-grey-500" icon="Envelope" />}
                    value={sendEmail}
                    onClick={() => setSendEmail(!sendEmail)}
                    tooltip="Send email notifications for new messages"
                  />
                )}
                <ForumIcon onClick={openConversationOptions} icon="EllipsisVertical" className={ACTION_ICON_CLASSES} />
              </div>
              <div className="flex min-h-0 flex-auto flex-col border-b border-grey-200">
                <ConversationContents
                  currentUserId={currentUserId}
                  conversation={selectedConversation}
                  sendEmail={sendEmail}
                />
              </div>
            </>
          )}
          {!selectedConversation && (
            <div className={classNames(
              "bottom-[10%] m-auto flex w-fit flex-col items-center gap-[25px]",
              // The below two lines make it look more visually centered
              "relative",
            )}>
              <div>
                <ForumIcon icon="LightbulbChat" className="text-grey-600 [--icon-size:100px]" />
              </div>
              <div>
                <div className="mb-2 text-center text-[16px] font-semibold">No conversation selected</div>
                <div className="text-center text-[14px] font-medium text-grey-600">{isFriendlyUI() ? "Connect with other users on the forum" : "Bother bother bother!"}</div>
              </div>
              <ButtonComponent onClick={openNewConversationDialog} className="bg-default text-[14px]">
                <ForumIcon icon="PencilSquare" className="relative -top-px mr-1 [--icon-size:22px]" /> Start a new conversation
              </ButtonComponent>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FriendlyInbox;


