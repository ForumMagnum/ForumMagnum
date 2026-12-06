import type { ForumTypeString } from '@/lib/instanceSettings';
import { getSiteUrl } from '../../vulcan-lib/utils';
import { userIsAdminOrMod, type PermissionableUser } from '../../vulcan-users/permissions';

/**
 * Get the title of a conversation, formatted like e.g. "Conversation with Alice and Bob and Charlie and Dave"
 */
export const conversationGetTitle = (conversation: ConversationsList, currentUser: UsersCurrent): string => {
  if (!!conversation.title) {
    return conversation.title
  } else if (conversation.participants) {
    const usernames = conversation.participants.map((participant) => participant.displayName)
    const otherParticipantNames = usernames.filter((u: string)=>u !== currentUser.displayName)
    return `Conversation with ${otherParticipantNames.join(' and ')}`
  } else {
    throw Error(`Can't create title for conversation ${conversation._id} for user ${currentUser._id} – missing participant info`)
  }
}

/**
 * Get the title of a conversation, formatted like e.g. "Bob, Charlie + 1 more"
 */
export const conversationGetFriendlyTitle = (conversation: ConversationsList, currentUserId: string): string => {
  if (!!conversation.title) {
    return conversation.title
  }

  const otherParticipants = conversation.participants?.filter((u)=> u._id !== currentUserId) ?? [];
  const participantNames = otherParticipants.map(participant => participant.displayName);

  if (participantNames.length > 0) {
    let title;
    if (participantNames.length === 2) {
      title = participantNames.join(' and ');
    } else {
      title = participantNames.slice(0, 2).join(', ');
      if (participantNames.length > 2) {
        title += ` + ${participantNames.length - 2} more`;
      }
    }
    return title;
  } else {
    return "Conversation";
  }
}

export const conversationGetPageUrl = (conversation: HasIdType): string => {
  return `/inbox?conversation=${conversation._id}`;
}

export const conversationGetAbsolutePageUrl = (conversation: HasIdType, forumType: ForumTypeString): string => {
  return getSiteUrl(forumType).slice(0, -1) + conversationGetPageUrl(conversation);
};

export const userCanStartConversations = (user: DbUser|UsersCurrent) => {
  if (user.deleted) return false
  if (user.conversationsDisabled) return false;
  return true
}

/** Whether a user answers moderator conversations on the team's behalf, rather than being the person moderators are talking to */
export const isTeamInboxStaff = (user: PermissionableUser|DbUser|null, teamAccountId: string|null): boolean => {
  return userIsAdminOrMod(user) || (!!user && user._id === teamAccountId);
}
