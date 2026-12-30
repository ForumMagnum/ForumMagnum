import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import EmailIcon from '@/lib/vendor/@material-ui/icons/src/Email';
import LWTooltip from "../common/LWTooltip";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const ConversationsMinimumInfoMultiQuery = gql(`
  query multiConversationModeratorMessageCountQuery($selector: ConversationSelector, $limit: Int, $enableTotal: Boolean) {
    conversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...ConversationsMinimumInfo
      }
      totalCount
    }
  }
`);

export const ModeratorMessageCount = ({userId}: {
  userId: string,
}) => {
  const { data, loading } = useQuery(ConversationsMinimumInfoMultiQuery, {
    variables: {
      selector: { moderatorConversations: { userId } },
      limit: 10,
      enableTotal: true,
    },
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });
  const totalCount = data?.conversations?.totalCount;

  if (totalCount === 0 || loading) return null

  return <LWTooltip title={`Moderator Conversation Count`}>
    <Link className="relative top-0.5 cursor-pointer type-body2 text-grey-600" to={`/inbox?isModInbox=true&userId=${userId}`}>
      {totalCount} <EmailIcon className="relative top-px h-[13px]"/>
    </Link>
  </LWTooltip>
}

export default ModeratorMessageCount


