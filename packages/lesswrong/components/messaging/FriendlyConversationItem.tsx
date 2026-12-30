import React, { useCallback } from "react";
import { truncate } from "../../lib/editor/ellipsize";
import classNames from "classnames";
import { conversationGetFriendlyTitle } from "../../lib/collections/conversations/helpers";
import UsersProfileImage from "../users/UsersProfileImage";
import FormatDate from "../common/FormatDate";
import { isFriendlyUI } from "@/themes/forumTheme";
import { useLocation } from "../../lib/routeUtil";
import qs from "qs";

const FriendlyConversationItem = ({conversation, currentUserId, selectedConversationId, setSelectedConversationId}: {
  conversation: ConversationsListWithReadStatus;
  currentUserId: string;
  selectedConversationId: string | undefined;
  setSelectedConversationId: React.Dispatch<React.SetStateAction<string | undefined>>;
}) => {
  const isSelected = selectedConversationId === conversation._id;
  const { location, query } = useLocation();

  const onClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Handle ctrl/cmd+click to open in new tab
    if (e.metaKey || e.ctrlKey) {
      const newQuery = { ...query, conversation: conversation._id };
      const search = qs.stringify(newQuery);
      const url = `${location.pathname}?${search}`;
      window.open(url, "_blank");
    } else {
      setSelectedConversationId(conversation._id);
    }
  }, [query, location.pathname, conversation._id, setSelectedConversationId]);

  if (!conversation) return null;

  const otherParticipants = conversation.participants?.filter((u)=> u._id !== currentUserId)
  // Handle case of conversation with yourself
  const firstParticipant = otherParticipants?.[0] ?? conversation.participants?.[0];
  const title = conversationGetFriendlyTitle(conversation, currentUserId)

  const latestMessagePlaintext = conversation.latestMessage?.contents?.plaintextMainText ?? ""
  // This will be truncated further by webkit-line-clamp. This truncation is just to avoid padding
  // the html with too much junk
  const previewText = truncate(latestMessagePlaintext, 400)
  const {hasUnreadMessages = false} = conversation;

  return (
    <div onClick={onClick} className={classNames(
      "flex cursor-pointer items-center border-b border-grey-200 bg-page-active-area-background py-3 pr-3 pl-4 hover:bg-grey-50",
      // Important to take precendence over unread styles
      isSelected && "bg-grey-100!",
    )}>
      {isFriendlyUI() && <UsersProfileImage
        user={firstParticipant}
        size={40}
        className="mr-3"
      />}
      <div className="w-full min-w-0">
        <div className="flex justify-between">
          <div className={classNames(
            "FriendlyConversationItem-title truncate text-[1.1rem] leading-[21px] text-grey-1000",
            hasUnreadMessages ? "font-bold" : "font-semibold",
          )}>
            {title}
          </div>
          <div className="mx-1 flex items-center gap-1.5 text-[13px] leading-[21px] font-medium text-grey-600">
            {hasUnreadMessages && <div className="size-2 rounded-full bg-primary-main" />}
            {conversation.latestActivity && <FormatDate date={conversation.latestActivity} />}
          </div>
        </div>
        <div className={classNames(
          "mt-0.5 truncate text-[13px]",
          hasUnreadMessages ? "font-semibold text-grey-1000" : "font-medium text-grey-600",
        )}>
          {previewText}
        </div>
      </div>
    </div>
  );
};

export default FriendlyConversationItem;


