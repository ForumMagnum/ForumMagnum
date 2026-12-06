import sortBy from 'lodash/sortBy';
import uniqBy from 'lodash/uniqBy';

export interface TeamInboxThread {
  conversation: TeamInboxConversation;
  appeal: RejectionAppealsModerationInfo | null;
}

/** A user moderators are talking with, and their threads in the order they were given */
export interface TeamInboxUser {
  user: SunshineUsersList;
  threads: TeamInboxThread[];
}

/** A thread needs a moderator while the user is waiting on a reply or a rejection review is undecided */
export function isTeamInboxThreadOpen({ conversation, appeal }: TeamInboxThread): boolean {
  return !!conversation.awaitingModeratorReply || appeal?.status === 'open';
}

/** Open threads, longest-waiting first */
export function sortOpenTeamInboxThreads(threads: TeamInboxThread[]): TeamInboxThread[] {
  return sortBy(threads, thread => thread.conversation.moderatorReplyWaitingSince ?? thread.appeal?.createdAt ?? thread.conversation.latestActivity);
}

/** Done threads, most recent activity first */
export function sortDoneTeamInboxThreads(threads: TeamInboxThread[]): TeamInboxThread[] {
  return sortBy(threads, thread => thread.conversation.latestActivity).reverse();
}

export function getTeamInboxThreads(
  awaitingReplyConversations: TeamInboxConversation[],
  openAppeals: RejectionAppealsModerationInfo[],
): TeamInboxThread[] {
  const awaitingReplyThreads = awaitingReplyConversations.map(conversation => ({
    conversation,
    appeal: openAppeals.find(appeal => appeal.conversation?._id === conversation._id) ?? null,
  }));
  const repliedAppealThreads = openAppeals.flatMap(appeal => (
    appeal.conversation && !awaitingReplyConversations.some(conversation => conversation._id === appeal.conversation?._id)
      ? [{ conversation: appeal.conversation, appeal }]
      : []
  ));
  return sortOpenTeamInboxThreads([...awaitingReplyThreads, ...repliedAppealThreads]);
}

/**
 * Combines newly loaded done conversations with the done threads we already
 * have, leaving out any that are open.
 */
export function mergeDoneTeamInboxThreads(
  doneConversations: DoneTeamInboxConversation[],
  existingDoneThreads: TeamInboxThread[],
  openThreads: TeamInboxThread[],
): TeamInboxThread[] {
  const openIds = new Set(openThreads.map(thread => thread.conversation._id));
  const loadedThreads = doneConversations.map(conversation => ({ conversation, appeal: conversation.rejectionAppeal }));
  const threads = uniqBy([...loadedThreads, ...existingDoneThreads], thread => thread.conversation._id)
    .filter(thread => !openIds.has(thread.conversation._id));
  return sortDoneTeamInboxThreads(threads);
}

/**
 * Adds a user's other moderator conversations to their inbox threads, open ones first.
 * The inbox's copy of a thread wins, since moderator actions update it.
 */
export function addUserConversationsToThreads(
  inboxThreads: TeamInboxThread[],
  userConversations: DoneTeamInboxConversation[],
): TeamInboxThread[] {
  const inboxThreadIds = new Set(inboxThreads.map(thread => thread.conversation._id));
  const otherThreads = userConversations
    .filter(conversation => !inboxThreadIds.has(conversation._id))
    .map(conversation => ({ conversation, appeal: conversation.rejectionAppeal }));
  const threads = [...inboxThreads, ...otherThreads];
  return [
    ...sortOpenTeamInboxThreads(threads.filter(isTeamInboxThreadOpen)),
    ...sortDoneTeamInboxThreads(threads.filter(thread => !isTeamInboxThreadOpen(thread))),
  ];
}

/** Lists each user moderators are talking with in these threads, in the order of their first thread */
export function groupTeamInboxThreadsByUser(threads: TeamInboxThread[]): TeamInboxUser[] {
  const userThreads = threads.flatMap(thread => (thread.conversation.nonStaffParticipants ?? []).map(user => ({ user, thread })));
  return uniqBy(userThreads.map(({ user }) => user), user => user._id).map(user => ({
    user,
    threads: userThreads.filter(userThread => userThread.user._id === user._id).map(({ thread }) => thread),
  }));
}

/** Users with an open thread, then (in their own list) users whose threads are all done */
export function getTeamInboxUsers(openThreads: TeamInboxThread[], doneThreads: TeamInboxThread[]): { openUsers: TeamInboxUser[]; doneUsers: TeamInboxUser[] } {
  const openUsers = groupTeamInboxThreadsByUser(openThreads);
  const openUserIds = new Set(openUsers.map(({ user }) => user._id));
  const doneUsers = groupTeamInboxThreadsByUser(doneThreads).filter(({ user }) => !openUserIds.has(user._id));
  return { openUsers, doneUsers };
}

export function updateTeamInboxThreadUser(threads: TeamInboxThread[], userId: string, fields: Partial<SunshineUsersList>): TeamInboxThread[] {
  return threads.map(thread => ({
    ...thread,
    conversation: {
      ...thread.conversation,
      nonStaffParticipants: thread.conversation.nonStaffParticipants?.map(user => user._id === userId ? { ...user, ...fields } : user) ?? null,
    },
  }));
}

/** The post or comment an appeal disputes */
export function getAppealedContentId(appeal: RejectionAppealsModerationInfo): string | null {
  return appeal.postId ?? appeal.commentId;
}

/** The status of each appeal in these threads, by the _id of the post or comment it disputes */
export function getAppealStatusByContentId(threads: TeamInboxThread[]): Map<string, RejectionAppealStatus> {
  return new Map(threads.flatMap(({ appeal }): Array<[string, RejectionAppealStatus]> => {
    const contentId = appeal && getAppealedContentId(appeal);
    return contentId && appeal.status ? [[contentId, appeal.status]] : [];
  }));
}
