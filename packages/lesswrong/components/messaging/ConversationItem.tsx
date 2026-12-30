import React from 'react';
import { conversationGetTitle } from '../../lib/collections/conversations/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import { POSTS_ITEM_LIKE_CLASSES, POSTS_ITEM_LIKE_TITLE_CLASSES } from '../localGroups/LocalGroupsItem'
import ArchiveIcon from '@/lib/vendor/@material-ui/icons/src/Archive';
import UnarchiveIcon from '@/lib/vendor/@material-ui/icons/src/Unarchive';
import classNames from 'classnames'
import { TooltipSpan } from '../common/FMTooltip';
import PostsItem2MetaInfo from "../posts/PostsItem2MetaInfo";
import UsersName from "../users/UsersName";
import FormatDate from "../common/FormatDate";
import ConversationPreview from "./ConversationPreview";
import { useMutation } from "@apollo/client/react";
import { gql } from '@/lib/generated/gql-codegen';

const ConversationsListUpdateMutation = gql(`
  mutation updateConversationInboxNavigation($selector: SelectorInput!, $data: UpdateConversationDataInput!) {
    updateConversation(selector: $selector, data: $data) {
      data {
        ...ConversationsList
      }
    }
  }
`);

const ConversationItem = ({conversation, currentUser, expanded}: {
  conversation: ConversationsList,
  currentUser: UsersCurrent,
  expanded?: boolean
}) => {
  const [updateConversation] = useMutation(ConversationsListUpdateMutation);

  const isArchived = conversation?.archivedByIds?.includes(currentUser._id)
  if (!conversation) return null

  const archiveIconClick = () => {
    const newArchivedByIds = isArchived
      ? (conversation.archivedByIds || []).filter(id => id !== currentUser._id)
      : [...(conversation.archivedByIds || []), currentUser._id]

    void updateConversation({
      variables: {
        selector: { _id: conversation._id },
        data: {archivedByIds: newArchivedByIds}
      }
    })
  }

  return (
    <div className={classNames(expanded && "shadow-[0_1px_5px_--alpha(var(--lw-color-grey-alpha)/10%)]")}>
      <div className={classNames(POSTS_ITEM_LIKE_CLASSES, "flex-wrap", isArchived && "opacity-50")}>
        <Link to={`/inbox?conversation=${conversation._id}`} className={classNames(
          POSTS_ITEM_LIKE_TITLE_CLASSES,
          "type-comment leading-[1.5em]!",
        )}>{conversationGetTitle(conversation, currentUser)}</Link>
        { conversation.participants
          ?.filter(user => user._id !== currentUser._id)
          .map(user => <span key={user._id} className="ml-4">
            <PostsItem2MetaInfo> <UsersName user={user} /> </PostsItem2MetaInfo>
          </span>)
        }
        {conversation.latestActivity && <span className="ml-4"><PostsItem2MetaInfo>
          <FormatDate date={conversation.latestActivity} />
        </PostsItem2MetaInfo></span>}
        {<div className="absolute top-0 -right-[18px] flex h-full w-[18px] cursor-pointer items-center justify-center opacity-0 group-hover/posts-item-like:opacity-20 max-md:hidden" onClick={archiveIconClick}>
          <TooltipSpan title={isArchived ? "Restore this conversation" : "Archive this conversation"} className="ml-4">
            {isArchived ? <UnarchiveIcon /> : <ArchiveIcon />}
          </TooltipSpan>
        </div>}
    </div>
      {expanded && <div className="mb-5 bg-page-active-area-background p-4">
        <ConversationPreview count={3} key={conversation._id} conversationId={conversation._id} showTitle={false} />
      </div>}
    </div>
  )
}

export default ConversationItem;


