import { getUserPingbackBySlug, getPostPingbackById, getPostPingbackBySlug, getTagPingbackBySlug, getPostPingbackByLegacyId } from '@/lib/pingback';
import { findPostByIdOrSlug } from "@/server/markdownApi/apiUtil";
import { aboutPostIdSetting, faqPostIdSetting, contactPostIdSetting } from '@/lib/instanceSettings';
import type { RouterLocation } from './parseRoute';
import type { ParamMap } from '../../../../.next/types/routes';

interface PingbackDocument {
  collectionName: CollectionNameString,
  documentId: string,
}

export type GetPingbackFunction = (parsedUrl: RouterLocation, context: ResolverContext) => Promise<PingbackDocument|null> | PingbackDocument|null

// ea-forum-look-here
const legacyRouteAcronym = 'lw';

const getTagPingbackByTagCatchAll = (parsedUrl: RouterLocation, context: ResolverContext) => {
  const slugPath = parsedUrl.params.slug;
  if (!slugPath) {
    return null;
  }

  const segments = slugPath.split('/');
  const slug = segments[0];
  if (!slug) {
    return null;
  }

  // The `'/tag/[[...slug]]'` route can represent `/tag/:slug` and
  // `/tag/:slug/discussion`; we ignore all other shapes.
  if (segments.length === 1 || (segments.length === 2 && segments[1] === 'discussion')) {
    return getTagPingbackBySlug(parsedUrl, slug, context);
  }

  return null;
};

type NextExistingRoute = keyof ParamMap;

async function markdownPostPingback(parsedUrl: RouterLocation, context: ResolverContext) {
  const post = await findPostByIdOrSlug(parsedUrl.params.idOrSlug, context);
  return post ? getPostPingbackById(parsedUrl, post._id) : null;
}

export const routePingbackMapping = {
  '/api/post/[idOrSlug]': markdownPostPingback,
  '/api/post/[idOrSlug]/comments/[commentId]': markdownPostPingback,
  '/posts/[_id]/[slug]/comment/[commentId]': (parsedUrl) => getPostPingbackById(parsedUrl, parsedUrl.params._id),
  '/users/[slug]': getUserPingbackBySlug,
  '/s/[_id]/p/[postId]': (parsedUrl) => getPostPingbackById(parsedUrl, parsedUrl.params.postId),
  '/highlights/[slug]': (parsedUrl, context) => getPostPingbackBySlug(parsedUrl, parsedUrl.params.slug, context),
  '/w/[slug]': (parsedUrl, context) => getTagPingbackBySlug(parsedUrl, parsedUrl.params.slug, context),
  '/w/[slug]/discussion': (parsedUrl, context) => getTagPingbackBySlug(parsedUrl, parsedUrl.params.slug, context),
  '/tag/[[...slug]]': getTagPingbackByTagCatchAll,
  '/about': (parsedUrl, context) => getPostPingbackById(parsedUrl, aboutPostIdSetting.get(context)),
  '/contact': (parsedUrl, context) => getPostPingbackById(parsedUrl, contactPostIdSetting.get(context)),
  '/faq': (parsedUrl, context) => getPostPingbackById(parsedUrl, faqPostIdSetting.get(context)),
  '/donate': (parsedUrl) => getPostPingbackById(parsedUrl, "LcpQQvcpWfPXvW7R9"),
  '/hpmor/[slug]': (parsedUrl, context) => getPostPingbackBySlug(parsedUrl, parsedUrl.params.slug, context),
  '/codex/[slug]': (parsedUrl, context) => getPostPingbackBySlug(parsedUrl, parsedUrl.params.slug, context),
  '/rationality/[slug]': (parsedUrl, context) => getPostPingbackBySlug(parsedUrl, parsedUrl.params.slug, context),
  '/events/[_id]': (parsedUrl) => getPostPingbackById(parsedUrl, parsedUrl.params._id),
  '/events/[_id]/[slug]': (parsedUrl) => getPostPingbackById(parsedUrl, parsedUrl.params._id),
  '/g/[groupId]/p/[_id]': (parsedUrl) => getPostPingbackById(parsedUrl, parsedUrl.params._id),
  '/posts/[_id]': (parsedUrl) => getPostPingbackById(parsedUrl, parsedUrl.params._id),
  '/posts/[_id]/[slug]': (parsedUrl) => getPostPingbackById(parsedUrl, parsedUrl.params._id),
  '/posts/slug/[slug]': (parsedUrl, context) => getPostPingbackBySlug(parsedUrl, parsedUrl.params.slug, context),
  [`/${legacyRouteAcronym}/[id]`]: (parsedUrl, context) => getPostPingbackByLegacyId(parsedUrl, parsedUrl.params.id, context),
  [`/${legacyRouteAcronym}/[id]/[slug]`]: (parsedUrl, context) => getPostPingbackByLegacyId(parsedUrl, parsedUrl.params.id, context),
} satisfies Partial<Record<NextExistingRoute, GetPingbackFunction>>;

export type PingbackRoutePattern = keyof typeof routePingbackMapping;
