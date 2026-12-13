import { frontpageEveryPostSetting } from '@/lib/instanceSettings';

// With the frontpageEveryPost setting on, a post goes on the frontpage when it
// is published, so moderators don't have to promote each one by hand. Only
// the moment of publishing counts: a post a moderator later moves off the
// frontpage stays off when it is edited.

interface FrontpageCandidate {
  draft?: boolean | null,
  isEvent?: boolean | null,
  shortform?: boolean | null,
  unlisted?: boolean | null,
  rejected?: boolean | null,
  submitToFrontpage?: boolean | null,
  frontpageDate?: Date | null,
}

function qualifies(post: FrontpageCandidate): boolean {
  return !post.draft
    && !post.isEvent
    && !post.shortform
    && !post.unlisted
    && !post.rejected
    && post.submitToFrontpage !== false
    && !post.frontpageDate;
}

export function frontpageDateOnCreate(document: FrontpageCandidate, context: ResolverContext): Date | undefined {
  if (!frontpageEveryPostSetting.get(context)) return undefined;
  return qualifies(document) ? new Date() : undefined;
}

export function frontpageDateOnUpdate(oldDocument: FrontpageCandidate, newDocument: FrontpageCandidate, context: ResolverContext): Date | undefined {
  if (!frontpageEveryPostSetting.get(context)) return undefined;
  const isBeingPublished = !!oldDocument.draft && !newDocument.draft;
  return isBeingPublished && qualifies(newDocument) ? new Date() : undefined;
}
