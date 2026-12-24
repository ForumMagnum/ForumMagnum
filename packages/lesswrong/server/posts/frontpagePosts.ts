import difference from 'lodash/difference';
import uniq from 'lodash/uniq';
import uniqBy from 'lodash/uniqBy';
import { getRequestVisitorActivity, PostsViews } from '@/lib/collections/posts/views';
import { classifyTagFilters, filterModeIsReduced, getDefaultFilterSettings, type FilterSettings } from '@/lib/filterSettings';
import { aboutPostIdSetting, frontpageDaysAgoCutoffSetting, type ForumTypeString } from '@/lib/instanceSettings';
import { loadByIds } from '@/lib/loaders';
import type { NativeRecommendedPost } from '@/lib/recombee/types';
import { getFrontpageScoringDefaults, resolveFrontpageScoring, usesReadStatusForScore, type FrontpageScoringOverrides, type FrontpageScoringParams } from '@/lib/scoring';
import { accessFilterMultiple } from '@/lib/utils/schemaUtils';
import { filterNonnull } from '@/lib/utils/typeGuardUtils';
import { viewTermsToQuery } from '@/lib/utils/viewUtils';
import type { CommentedPostFilter } from '../repos/CommentsRepo';
import { performQueryFromViewParameters } from '../resolvers/defaultResolvers';

export interface ClassicFrontpagePostsSettings {
  filterSettings?: FilterSettings,
  excludedPostIds?: string[],
  scoringOverrides?: FrontpageScoringOverrides,
}

interface LatestFrontpagePostsArgs {
  limit: number,
  firstPage: boolean,
  offset?: number,
  excludedPostIds: string[],
  filterSettings: FilterSettings,
  scoringOverrides?: FrontpageScoringOverrides,
}

export interface FrontpageCandidates {
  ranked: DbPost[],
  reserved: DbPost[],
  readPostIds: string[],
  readPostsCap: number,
}

interface ClassicTopOfList {
  postIds: string[],
  curatedPostIds: string[],
  readPostIds: string[],
}

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const WELCOME_POST_MAX_ACCOUNT_AGE_MS = 90 * DAY_IN_MS;
const TOP_OF_LIST_CURATED_COUNT = 2;
const MAX_TOP_OF_LIST_POSTS = TOP_OF_LIST_CURATED_COUNT + 1;
const NO_TOP_OF_LIST: ClassicTopOfList = { postIds: [], curatedPostIds: [], readPostIds: [] };

const getUserHiddenPostIds = (context: ResolverContext): string[] =>
  context.currentUser?.hiddenPostsMetadata?.map(metadata => metadata.postId) ?? [];

function getReservedRecentPosts(newest: DbPost[], readPostIds: string[], filterSettings: FilterSettings, forumType: ForumTypeString) {
  const { softFiltered } = classifyTagFilters(filterSettings.tags ?? [], forumType);
  const reducedTags = softFiltered.filter(tag => filterModeIsReduced(tag.filterMode));
  const reducePersonalBlogs = filterModeIsReduced(filterSettings.personalBlog);
  return newest.filter(post =>
    post.baseScore > 0 &&
    !readPostIds.includes(post._id) &&
    (!reducePersonalBlogs || post.frontpageDate) &&
    !reducedTags.some(tag => post.tagRelevance?.[tag.tagId] > 0)
  );
}

export async function getCommentedPostIdsForScore(scoring: FrontpageScoringParams, filter: CommentedPostFilter, context: ResolverContext): Promise<string[]|undefined> {
  if (!context.currentUser || scoring.commentedPostBonus === 0) return undefined;
  return context.repos.comments.getCommentedPostIds(context.currentUser._id, filter);
}

export async function getFrontpageCandidates(args: LatestFrontpagePostsArgs, context: ResolverContext): Promise<FrontpageCandidates> {
  const { limit, firstPage, offset, excludedPostIds, filterSettings } = args;
  const notPostIds = [...excludedPostIds, ...getUserHiddenPostIds(context)];
  const cutoffDate = new Date(Date.now() - (frontpageDaysAgoCutoffSetting.get(context) * DAY_IN_MS));
  const scoringOverrides = { ...getFrontpageScoringDefaults(!!context.currentUser), ...args.scoringOverrides };
  const scoring = resolveFrontpageScoring(scoringOverrides, context.currentUser);
  const { readPostsCap } = scoring;
  const reservedSlots = firstPage ? Math.min(scoring.reservedRecentSlots, limit) : 0;
  const needsReadStatus = usesReadStatusForScore(scoring) || readPostsCap < 1 || reservedSlots > 0;
  const [readPostIds, commentedPostIds] = await Promise.all([
    context.currentUser && needsReadStatus
      ? context.repos.readStatuses.getReadPostIdsPostedSince(context.currentUser._id, cutoffDate)
      : [],
    getCommentedPostIdsForScore(scoring, { frontpagePostsSince: cutoffDate }, context),
    getRequestVisitorActivity(context),
  ]);

  const postsTerms: PostsViewTerms = {
    view: "magic",
    forum: true,
    limit,
    filterSettings,
    after: cutoffDate.toISOString(),
    scoringOverrides,
    readPostIds,
    commentedPostIds,
    ...(notPostIds.length ? { notPostIds } : {}),
    ...(offset ? { offset } : {}),
  };

  const postsQuery = await viewTermsToQuery(PostsViews, postsTerms, undefined, context);
  const [ranked, newest, unread] = await Promise.all([
    performQueryFromViewParameters(context.Posts, postsTerms, postsQuery),
    reservedSlots > 0
      ? context.Posts.find(postsQuery.selector, { sort: { postedAt: -1, _id: -1 }, limit: reservedSlots }).fetch()
      : null,
    readPostsCap < 1 && readPostIds.length
      ? performQueryFromViewParameters(context.Posts, postsTerms, {
        ...postsQuery,
        selector: { $and: [postsQuery.selector, { _id: { $nin: readPostIds } }] },
      })
      : [],
  ]);
  return {
    ranked: [...ranked, ...unread],
    reserved: newest ? getReservedRecentPosts(newest, readPostIds, filterSettings, context.forumType) : [],
    readPostIds,
    readPostsCap,
  };
}

export async function getReadPostIds(postIds: readonly string[], context: ResolverContext): Promise<string[]> {
  const { currentUser } = context;
  if (!currentUser || !postIds.length) {
    return [];
  }
  const readStatuses = await context.ReadStatuses.find(
    { postId: { $in: postIds }, userId: currentUser._id, isRead: true },
    undefined,
    { postId: 1 },
  ).fetch();
  return filterNonnull(readStatuses.map(readStatus => readStatus.postId));
}

function takeWithReadCap(posts: DbPost[], limit: number, read: Set<string>, cap: number): DbPost[] {
  if (cap === 1) return posts.slice(0, limit);
  const unreadCount = posts.filter(post => !read.has(post._id)).length;
  let readSlots = Math.min(limit, posts.length - unreadCount);
  while (readSlots > 0 && readSlots / Math.min(limit, unreadCount + readSlots) > cap) {
    readSlots--;
  }
  const page: DbPost[] = [];
  for (const post of posts) {
    if (page.length >= limit) break;
    if (read.has(post._id)) {
      if (!readSlots) continue;
      readSlots--;
    }
    page.push(post);
  }
  return page;
}

export function selectFrontpagePosts(
  { ranked, reserved, readPostIds, readPostsCap }: FrontpageCandidates,
  limit: number,
  topPosts: DbPost[] = [],
  readTopIds: string[] = [],
): DbPost[] {
  const candidates = uniqBy([...reserved, ...topPosts, ...ranked], post => post._id);
  const read = new Set([...readPostIds, ...readTopIds]);
  const selected = takeWithReadCap(candidates, limit, read, readPostsCap);
  if (!reserved.length) return selected;

  const selectedIds = new Set(selected.map(post => post._id));
  const pinned = uniqBy([...topPosts, ...ranked.filter(post => post.sticky)], post => post._id)
    .filter(post => selectedIds.has(post._id));
  const pinnedIds = new Set(pinned.map(post => post._id));
  const page = selected.slice(reserved.length).filter(post => !pinnedIds.has(post._id));
  for (const post of reserved.slice(0, limit)) {
    if (pinnedIds.has(post._id)) continue;
    const index = Math.floor(Math.random() * (page.length + 1));
    page.splice(index, 0, post);
  }
  return [...pinned, ...page];
}

const userGetsWelcomePost = (currentUser: DbUser | null): boolean =>
  !currentUser || (Date.now() - currentUser.createdAt.getTime()) <= WELCOME_POST_MAX_ACCOUNT_AGE_MS;

async function getClassicTopOfList(context: ResolverContext): Promise<ClassicTopOfList> {
  const curatedTerms: PostsViewTerms = { view: 'curated', limit: TOP_OF_LIST_CURATED_COUNT };
  const curatedQuery = await viewTermsToQuery(PostsViews, curatedTerms, undefined, context);
  const curatedPosts = await context.Posts.find(curatedQuery.selector, curatedQuery.options, { _id: 1 }).fetch();
  const curatedPostIds = curatedPosts.map(post => post._id);
  const welcomePostIds = userGetsWelcomePost(context.currentUser) ? [aboutPostIdSetting.get(context)] : [];

  // The newest curated post stays at the top of the list after it's been read
  const hiddenOnceReadPostIds = [...welcomePostIds, ...curatedPostIds.slice(1)];
  const readPostIds = await getReadPostIds([...welcomePostIds, ...curatedPostIds], context);
  const notShownPostIds = [...readPostIds.filter(id => hiddenOnceReadPostIds.includes(id)), ...getUserHiddenPostIds(context)];

  return {
    postIds: uniq(difference([...welcomePostIds, ...curatedPostIds], notShownPostIds)),
    curatedPostIds: difference(curatedPostIds, notShownPostIds),
    readPostIds,
  };
}

const toClassicFrontpagePost = (post: Partial<DbPost>, topOfList: ClassicTopOfList): NativeRecommendedPost => {
  const isTopOfList = !!post._id && topOfList.postIds.includes(post._id);
  const isTopOfListCurated = !!post._id && topOfList.curatedPostIds.includes(post._id);
  return { post, curated: isTopOfListCurated, stickied: !isTopOfList && !!post.sticky };
};

export async function getClassicFrontpagePosts(limit: number, settings: ClassicFrontpagePostsSettings, context: ResolverContext): Promise<NativeRecommendedPost[]> {
  const filterSettings = settings.filterSettings ?? context.currentUser?.frontpageFilterSettings ?? getDefaultFilterSettings(context.forumType);
  const excludedPostIds = settings.excludedPostIds ?? [];
  const continuesExistingList = excludedPostIds.length > 0;

  // The latest posts are fetched without waiting to learn which posts are at
  // the top of the list, so fetch enough to still fill the list after removing those.
  const [topOfList, candidates] = await Promise.all([
    continuesExistingList ? NO_TOP_OF_LIST : getClassicTopOfList(context),
    getFrontpageCandidates({
      limit: continuesExistingList ? limit : limit + MAX_TOP_OF_LIST_POSTS,
      firstPage: !continuesExistingList,
      excludedPostIds,
      filterSettings,
      scoringOverrides: settings.scoringOverrides,
    }, context),
  ]);

  const topOfListPosts = filterNonnull(await loadByIds(context, 'Posts', topOfList.postIds));
  const posts = selectFrontpagePosts(candidates, limit, topOfListPosts, topOfList.readPostIds);
  const visiblePosts = await accessFilterMultiple(context.currentUser, 'Posts', posts, context);

  return visiblePosts.map(post => toClassicFrontpagePost(post, topOfList));
}
