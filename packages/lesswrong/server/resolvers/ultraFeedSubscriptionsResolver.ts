import gql from 'graphql-tag';
import moment from '@/lib/moment-timezone';
import { filterNonnull } from '@/lib/utils/typeGuardUtils';
import { randomId } from '@/lib/random';
import { buildDistinctLinearThreads, generateThreadHash } from '@/server/ultraFeed/ultraFeedThreadHelpers';
import { classifyTagFilters, FilterSettings } from '@/lib/filterSettings';
import { FeedPostMetaInfo, FeedCommentMetaInfo, UltraFeedResolverType, FeedItemSourceType } from '@/components/ultraFeed/ultraFeedTypes';
import { backgroundTask } from '../utils/backgroundTask';
import { 
  loadMultipleEntitiesById, 
  FilteredEntity,
  createUltraFeedResponse,
  UltraFeedEventInsertData
} from './ultraFeedResolverHelpers';
import {
  toPostRankable,
  toThreadRankable,
  scoreItems,
} from '../ultraFeed/ultraFeedRanking';
import type {
  MappablePreparedThread,
} from '../ultraFeed/ultraFeedRankingTypes';
import { serverCaptureEvent } from "../analytics/serverAnalyticsWriter";
import { insertTimeMarkers, SubscribedFeedEntryType } from '../ultraFeed/feedTimeMarkers';
import UltraFeedEvents from '../collections/ultraFeedEvents/collection';
import { accessFilterMultiple } from '@/lib/utils/schemaUtils';

interface SubscribedFeedDateCutoffs {
  initialCommentCandidateLookbackDays: number;
  commentServedEventRecencyHours: number;
}

const SUBSCRIBED_FEED_DATE_CUTOFFS: SubscribedFeedDateCutoffs = {
  initialCommentCandidateLookbackDays: 30,
  commentServedEventRecencyHours: 48,
};

export const ultraFeedSubscriptionsTypeDefs = gql`
  extend type Query {
    UltraFeedSubscriptions(
      limit: Int,
      cutoff: Date,
      offset: Int,
      settings: JSON
    ): UltraFeedQueryResults!
  }
`;

interface UltraFeedSubscriptionsArgs {
  limit?: number;
  cutoff?: Date | null;
  offset?: number;
  settings?: any;
}

interface SliceTarget {
  commentId: string;
  postedAt: Date;
}

/**
 * A permissions-filtered comment that has a postedAt (which everyone can read,
 * so in practice filtering never removes it).
 */
interface FeedComment extends FilteredEntity<DbComment> {
  postedAt: Date;
}

function isFeedComment(comment: FilteredEntity<DbComment>): comment is FeedComment {
  return !!comment.postedAt;
}

/**
 * Scores feed items and returns new items with ranking metadata attached.
 * This does not impact the display of items, it is just so developers can better understand the scoring algorithm.
 */
function addRankingMetadata<T extends {
  type: SubscribedFeedEntryType;
  data: {
    _id: string;
    post?: Partial<DbPost> | null;
    postMetaInfo?: FeedPostMetaInfo;
    comments?: FeedComment[];
    commentMetaInfos?: Record<string, FeedCommentMetaInfo>;
  };
}>(feedItems: T[]): T[] {
  const now = new Date();
  const rankableItemsForScoring = feedItems
    .filter(item => item.type === 'feedPost' || item.type === 'feedCommentThread')
    .map(item => {
      if (item.type === 'feedPost' && item.data.post && item.data.postMetaInfo) {
        return toPostRankable({ post: item.data.post, postMetaInfo: item.data.postMetaInfo }, now);
      } else if (item.type === 'feedCommentThread' && item.data.comments && item.data.commentMetaInfos) {
        const threadForScoring: MappablePreparedThread = {
          comments: item.data.comments
            .filter((c): c is FeedComment & { postId: string } => !!c.postId)
            .map(c => ({
              commentId: c._id,
              postId: c.postId,
              baseScore: c.baseScore ?? 0,
              topLevelCommentId: c.topLevelCommentId,
              metaInfo: item.data.commentMetaInfos?.[c._id] ?? null,
            })),
          primarySource: 'subscriptionsComments',
        };
        return toThreadRankable(threadForScoring, undefined, now);
      }
      return null;
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);
  
  const scoredItems = scoreItems(rankableItemsForScoring);
  const scoresById = new Map(scoredItems.map(si => [si.id, si]));
  
  return feedItems.map((item, index) => {
    if (item.type === 'feedPost' && item.data.post?._id) {
      const scored = scoresById.get(item.data.post._id);
      if (scored && item.data.postMetaInfo) {
        return {
          ...item,
          data: {
            ...item.data,
            postMetaInfo: {
              ...item.data.postMetaInfo,
              rankingMetadata: {
                scoreBreakdown: scored.breakdown,
                selectionConstraints: [],
                position: index,
                rankedItemType: 'post' as const,
              },
            },
          },
        };
      }
    } else if (item.type === 'feedCommentThread' && item.data.comments) {
      const threadHash = generateThreadHash(item.data.comments.map(c => c._id));
      const scored = scoresById.get(threadHash);
      if (scored && item.data.commentMetaInfos && item.data.comments[0]) {
        const firstCommentId = item.data.comments[0]._id;
        const firstCommentMetaInfo = item.data.commentMetaInfos[firstCommentId] ?? {
          sources: ['subscriptionsComments'] as const,
          descendentCount: 0,
          displayStatus: 'expanded' as const,
        };
        
        return {
          ...item,
          data: {
            ...item.data,
            commentMetaInfos: {
              ...item.data.commentMetaInfos,
              [firstCommentId]: {
                ...firstCommentMetaInfo,
                rankingMetadata: {
                  scoreBreakdown: scored.breakdown,
                  selectionConstraints: [],
                  position: index,
                  rankedItemType: 'commentThread' as const,
                },
              },
            },
          },
        };
      }
    }
    return item;
  });
}

export const ultraFeedSubscriptionsQueries = {
  UltraFeedSubscriptions: async (_root: void, args: UltraFeedSubscriptionsArgs, context: ResolverContext) => {
    
    const startTime = Date.now();
    const { currentUser } = context;
    if (!currentUser) throw new Error('Must be logged in to fetch UltraFeedSubscriptions.');

    const limit = args.limit ?? 20;
    const offset = args.offset ?? 0;
    const hideRead = !!(args.settings?.subscriptionsFeedSettings?.hideRead);
    
    const userTimezone = currentUser.lastUsedTimezone;
    const timezoneOffset = userTimezone ? -moment.tz(userTimezone).utcOffset() : 0;

    const postsRepo = context.repos.posts;
    const commentsRepo = context.repos.comments;

    const subscribedPostFilterSettings: FilterSettings = {
      tags: [],
      personalBlog: 'Default',
    };

    const [postRows, allComments] = await Promise.all([
      postsRepo.getLatestAndSubscribedFeedPosts(
        context,
        {
          filterSettings: subscribedPostFilterSettings,
          maxAgeDays: 60,
          limit: 1000,
          restrictToFollowedAuthors: true,
          filterOutReadOrViewed: false,
        }
      ),
      commentsRepo.getCommentsForFeed(
        currentUser._id, 
        2000, 
        SUBSCRIBED_FEED_DATE_CUTOFFS.initialCommentCandidateLookbackDays,
        SUBSCRIBED_FEED_DATE_CUTOFFS.commentServedEventRecencyHours,
        classifyTagFilters(subscribedPostFilterSettings.tags, context.forumType),
        true
      )
    ]);
    
    // Feed only shows comments on posts, not tag comments. If we introduce tag comments, we'll need to update this.
    const subscriptionComments = allComments.filter(c => c.postId !== null);

    const postIdsFromPosts = postRows.map(r => r.post._id).filter((id): id is string => !!id);
    const postIdsFromComments: string[] = Array.from(new Set(subscriptionComments.map(c => c.postId)));
    const allPostIds = Array.from(new Set([...postIdsFromPosts, ...postIdsFromComments]));

    const commentIds = subscriptionComments.map(c => c.commentId);
    const commentDataById = new Map<string, typeof subscriptionComments[number]>(
      subscriptionComments.map(c => [c.commentId, c])
    );

    const [{ postsById, commentsById }, postReadStatuses] = await Promise.all([
      loadMultipleEntitiesById(context, {
        posts: allPostIds,
        comments: commentIds
      }),
      // Get read statuses for all posts that appear in comment threads
      postsRepo.getPostReadStatuses(postIdsFromComments, currentUser?._id ?? null)
    ]);

    const targetsByHourAndThread = new Map<string, Map<string, SliceTarget[]>>();

    for (const c of subscriptionComments) {
      if (!c.isInitialCandidate || !c.postedAt) continue;
      const hourKey = new Date(c.postedAt);
      hourKey.setMinutes(0, 0, 0);
      const hourStr = hourKey.toISOString();
      const threadId = c.topLevelCommentId ?? c.commentId;
      if (!targetsByHourAndThread.has(hourStr)) {
        targetsByHourAndThread.set(hourStr, new Map());
      }
      const byThread = targetsByHourAndThread.get(hourStr)!;
      if (!byThread.has(threadId)) {
        byThread.set(threadId, []);
      }
      byThread.get(threadId)!.push({ commentId: c.commentId, postedAt: c.postedAt });
    }

    const commentsByThread = new Map<string, typeof subscriptionComments>();
    for (const c of subscriptionComments) {
      const threadId = c.topLevelCommentId ?? c.commentId;
      if (!commentsByThread.has(threadId)) {
        commentsByThread.set(threadId, []);
      }
      commentsByThread.get(threadId)!.push(c);
    }

    type FeedItem = { 
      type: SubscribedFeedEntryType; 
      sortDate: Date; 
      data: {
        _id: string;
        post?: Partial<DbPost> | null;
        postMetaInfo?: FeedPostMetaInfo;
        comments?: FeedComment[];
        commentMetaInfos?: Record<string, FeedCommentMetaInfo>;
        postSources?: string[];
        users?: DbUser[];
      };
    };
    const feedItems: FeedItem[] = [];

    for (const row of postRows) {
      const post = row.post;
      if (!post?._id) continue;
      if (hideRead && (row.postMetaInfo?.lastViewed || row.postMetaInfo?.lastInteracted)) {
        continue;
      }
      feedItems.push({
        type: 'feedPost',
        sortDate: post.postedAt ?? new Date(),
        data: {
          _id: post._id,
          post,
          postMetaInfo: { 
            servedEventId: randomId(), 
            sources: ['subscriptionsPosts'] as const,
            lastViewed: row.postMetaInfo?.lastViewed ?? null,
            lastInteracted: row.postMetaInfo?.lastInteracted ?? null,
            highlight: !(row.postMetaInfo?.lastViewed || row.postMetaInfo?.lastInteracted),
            displayStatus: 'expanded' as const,
            isRead: !!(row.postMetaInfo?.lastViewed || row.postMetaInfo?.lastInteracted),
          },
        },
      });
    }

    for (const [hourStr, byThread] of targetsByHourAndThread) {
      for (const [threadId, targets] of byThread) {
        const commentsInThread = commentsByThread.get(threadId) ?? [];
        const paths = buildDistinctLinearThreads(commentsInThread);
        if (paths.length === 0) continue;
        const targetSet = new Set(targets.map(t => t.commentId));
        const selected: string[][] = [];
        const commentsInPaths = paths.map(p => p.map(pc => pc.commentId));

        let remainingTargets = targetSet.size;
        while (remainingTargets > 0) {
          let bestIdx = -1;
          let bestCover = 0;
          for (let i = 0; i < commentsInPaths.length; i++) {
            const covered = commentsInPaths[i].filter(id => targetSet.has(id)).length;
            if (covered > bestCover) {
              bestCover = covered;
              bestIdx = i;
            }
          }
          if (bestIdx === -1 || bestCover === 0) break;
          const chosen = commentsInPaths[bestIdx];
          selected.push(chosen);
          chosen.forEach(id => targetSet.delete(id));
          remainingTargets = targetSet.size;
        }

        for (const pathCommentIds of selected) {
          const loadedComments = filterNonnull(pathCommentIds.map(id => commentsById.get(id))).filter(isFeedComment);
          if (loadedComments.length === 0) continue;

          const hourStart = new Date(hourStr);
          const hourEnd = new Date(hourStart.getTime() + (60 * 60 * 1000));
          
          // When showing a comment thread at 3:00, we only want to include comments up to 3:00 and not "acausally" include later comments.
          // Previously we did and it results in duplicate and confusing items.
          const commentsUpToThisHour = loadedComments.filter(c => c.postedAt <= hourEnd);
          if (commentsUpToThisHour.length === 0) continue;
          
          const targetsInSlice = commentsUpToThisHour.filter(c => c.postedAt >= hourStart && c.postedAt < hourEnd && c.userId && c.userId !== currentUser._id);
          const latestInSlice = targetsInSlice.length > 0 ? new Date(Math.max(...targetsInSlice.map(c => c.postedAt.getTime()))) : null;
          const overallLatest = commentsUpToThisHour.length > 0 ? new Date(Math.max(...commentsUpToThisHour.map(c => c.postedAt.getTime()))) : null;
          const sortDate = latestInSlice ?? overallLatest ?? commentsUpToThisHour[commentsUpToThisHour.length - 1].postedAt;

          const firstComment = commentsUpToThisHour[0];
          const postId = firstComment.postId;
          const post = postId ? postsById.get(postId) : undefined;

          const isParentPostRead = postId ? (postReadStatuses.get(postId) ?? false) : false;

          const commentMetaInfos: Record<string, FeedCommentMetaInfo> = {};
          commentsUpToThisHour.forEach(c => {
            const src = commentDataById.get(c._id);
            commentMetaInfos[c._id] = {
              sources: ['subscriptionsComments'] as const,
              displayStatus: 'expanded' as const,
              servedEventId: randomId(),
              postedAt: c.postedAt,
              descendentCount: c.descendentCount ?? 0,
              directDescendentCount: 0,
              highlight: !(src?.lastViewed || src?.lastInteracted),
              lastServed: null,
              lastViewed: src?.lastViewed ?? null,
              lastInteracted: src?.lastInteracted ?? null,
              fromSubscribedUser: !!src?.fromSubscribedUser,
              isParentPostRead,
            };
          });

          const threadStableId = generateThreadHash(commentsUpToThisHour.map(c => c._id));

          // If hideRead is enabled, skip threads where all comments by subscribed authors are read
          if (hideRead) {
            const allCommentsRead = commentsUpToThisHour
              .filter((c: FeedComment) => commentDataById.get(c._id)?.fromSubscribedUser)
              .every((c: FeedComment) => {
                const { fromSubscribedUser, lastViewed, lastInteracted } = commentDataById.get(c._id) ?? {};

                return fromSubscribedUser && (!!(lastViewed || lastInteracted));
              });
            if (allCommentsRead) {
              continue;
            }
          }

          feedItems.push({
            type: 'feedCommentThread',
            sortDate,
            data: {
              _id: `${threadStableId}_${hourStr}`,
              comments: commentsUpToThisHour,
              commentMetaInfos,
              postSources: ['subscriptionsComments'],
              post,
            },
          });
        }
      }
    }

    const feedItemsWithMetadata = addRankingMetadata(feedItems);

    feedItemsWithMetadata.sort((a, b) => (b.sortDate.getTime() - a.sortDate.getTime()) || (a.type < b.type ? -1 : 1));

    // Paginate by cutoff (the sortDate of the last item on the previous page)
    // rather than by offset. This list is recomputed on every request, and
    // shifts between page loads when new items appear at the top or when
    // hideRead drops items the user has read since. Offset is only used to
    // count how many items have been served so far.
    const cutoff = args.cutoff;
    const itemsAfterCutoff = cutoff
      ? feedItemsWithMetadata.filter(item => item.sortDate < cutoff)
      : feedItemsWithMetadata;
    const pageStart = offset ?? 0;
    const pageCore = itemsAfterCutoff.slice(0, limit);
    const hasMore = itemsAfterCutoff.length > pageCore.length;

    const pageItems: typeof feedItemsWithMetadata = [];
    // Insert a suggestions entry after every N feed items
    for (let i = 0; i < pageCore.length; i++) {
      pageItems.push(pageCore[i]);
      const globalIndex = pageStart + i + 1;
      // Avoid inserting a suggestion at page boundaries (where it would appear adjacent to the static suggestions block rendered after the feed)
      const isLastCoreItem = i === pageCore.length - 1;
      if (globalIndex % 20 === 0 && !isLastCoreItem) {
        pageItems.push({
          type: 'feedSubscriptionSuggestions',
          sortDate: new Date(),
          data: { _id: randomId() }
        });
      }
    }
    
    const hasSuggestions = pageItems.some(it => it.type === 'feedSubscriptionSuggestions');
    const unfilteredSuggestedUsers = hasSuggestions ? await context.repos.users.getSubscriptionFeedSuggestedUsersForLoggedIn(currentUser._id, 40) : [];
    const suggestedUsers = await accessFilterMultiple(currentUser, 'Users', unfilteredSuggestedUsers, context);

    const eventsToCreate: UltraFeedEventInsertData[] = [];
    pageItems.forEach((item, index) => {
      const itemIndex = (offset ?? 0) + index;
      if (item.type === 'feedPost') {
        const post = item.data.post;
        if (post?._id) {
          const servedEventId = item.data.postMetaInfo?.servedEventId ?? randomId();
          eventsToCreate.push({
            _id: servedEventId,
            userId: currentUser._id,
            eventType: 'served',
            collectionName: 'Posts',
            documentId: post._id,
            event: { feedType: 'following', itemIndex, sources: ['subscriptionsPosts'] },
          });
        }
      } else if (item.type === 'feedCommentThread') {
        const commentsList: FeedComment[] = item.data.comments ?? [];
        commentsList.forEach((c: FeedComment, commentIndex: number) => {
          const servedEventId = item.data.commentMetaInfos?.[c._id]?.servedEventId ?? randomId();
          eventsToCreate.push({
            _id: servedEventId,
            userId: currentUser._id,
            eventType: 'served',
            collectionName: 'Comments',
            documentId: c._id,
            event: { feedType: 'following', itemIndex, commentIndex, sources: ['subscriptionsComments'] },
          });
        });
      }
    });
    if (eventsToCreate.length > 0) {
      backgroundTask(UltraFeedEvents.rawInsertMany(eventsToCreate as DbUltraFeedEvent[]));
    }

    const baseResults: UltraFeedResolverType[] = pageItems.map(item => {
      if (item.type === 'feedPost' && item.data.post) {
        const postMetaInfo: FeedPostMetaInfo = item.data.postMetaInfo ?? {
          sources: ['subscriptionsPosts'],
          highlight: false,
          displayStatus: 'expanded',
        };
        return { type: 'feedPost', feedPost: { _id: item.data._id, post: item.data.post, postMetaInfo } };
      }
      if (item.type === 'feedCommentThread') {
        return { 
          type: 'feedCommentThread',
          feedCommentThread: {
            ...item.data,
            comments: item.data.comments ?? [],
            commentMetaInfos: item.data.commentMetaInfos ?? {},
            postSources: item.data.postSources as FeedItemSourceType[] | undefined,
          },
        };
      }
      return { 
        type: 'feedSubscriptionSuggestions', 
        feedSubscriptionSuggestions: { 
          _id: `subscription-suggestions-${offset}`,
          suggestedUsers: suggestedUsers ?? [],
        } 
      };
    });

    const results = insertTimeMarkers(pageItems, baseResults, timezoneOffset, cutoff);

    // A null cutoff tells the client it has reached the end of the feed
    const nextCutoff = (hasMore && pageCore.length > 0) ? pageCore[pageCore.length - 1].sortDate : null;

    // Compute endOffset based on core items only (exclude suggestion entries)
    const response = createUltraFeedResponse(results, offset ?? 0, null, nextCutoff);
    const trueEndOffset = pageStart + pageCore.length;
    
    const executionTime = Date.now() - startTime;
    serverCaptureEvent('subscribedFeedPerformance', {
      subscribedFeedResolverTotalExecutionTime: executionTime,
      offset: offset ?? 0,
      userId: currentUser._id,
      resultCount: results.length,
      feedType: 'Following',
    });
    
    return { ...response, endOffset: trueEndOffset };
  },
};
