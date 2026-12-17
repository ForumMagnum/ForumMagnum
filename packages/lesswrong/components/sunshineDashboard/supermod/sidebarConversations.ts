/** How many conversations a collapsed Conversations section previews outside the inbox view. */
export const COLLAPSED_CONVERSATION_COUNT = 2;

interface ConversationRow {
  conversation: { _id: string };
}

/**
 * Which of a user's conversations the sidebar's Conversations section lists.
 *
 * The inbox view already shows the open thread in full, so that thread is left
 * out, and the others stay behind the section's toggle so the thread and its
 * appeal get the space. Elsewhere a collapsed section previews the latest few.
 */
export function getSidebarConversationRows<T extends ConversationRow>({ conversations, expanded, inboxViewConversationId }: {
  conversations: T[];
  expanded: boolean;
  inboxViewConversationId: string | undefined;
}): { listed: T[]; visible: T[]; hiddenCount: number } {
  const inInboxView = inboxViewConversationId !== undefined;
  const listed = inInboxView
    ? conversations.filter(({ conversation }) => conversation._id !== inboxViewConversationId)
    : conversations;
  const collapsedCount = inInboxView ? 0 : COLLAPSED_CONVERSATION_COUNT;
  const visible = expanded ? listed : listed.slice(0, collapsedCount);
  return { listed, visible, hiddenCount: listed.length - visible.length };
}
