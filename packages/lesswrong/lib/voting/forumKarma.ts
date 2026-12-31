import type { ForumTypeString } from '@/lib/instanceSettings';

export function getForumKarma(document: Pick<VoteableType, "baseScore"|"afBaseScore"|"af">, forumType: ForumTypeString): number {
  const showAfKarma = forumType === 'AlignmentForum' && document.af;
  return (showAfKarma ? document.afBaseScore : document.baseScore) ?? 0;
}
