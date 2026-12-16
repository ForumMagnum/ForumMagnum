import { createHash } from 'crypto';
import { completeUserModeration, recordModerationTemplateUsage, type UserModerationOptions } from './moderationActions';
import { getReviewQueueUsers } from "@/server/users/reviewQueue";
import { loadByIds } from "@/lib/loaders";
import { maxDocumentsPerRequestSetting } from "@/lib/instanceSettings";
import { MODERATION_TEMPLATE_USED_EVENT } from '@/lib/collections/moderationTemplates/constants';
import { LWEvents } from '../../server/collections/lwevents/collection';
import { userIsAdmin, userIsAdminOrMod } from '../../lib/vulcan-users/permissions';
import { getCommentSubtree } from '../utils/commentTreeUtils';
import { Comments } from '../../server/collections/comments/collection';
import { Users } from '../../server/collections/users/collection';
import { Posts } from '../../server/collections/posts/collection';
import moment from 'moment';
import uniq from 'lodash/uniq';
import countBy from 'lodash/countBy';
import groupBy from 'lodash/groupBy';
import gql from 'graphql-tag';
import { createComment, updateComment } from '../collections/comments/mutations';
import { updatePost } from '../collections/posts/mutations';
import { updateUser } from '../collections/users/mutations';
import { userGetDisplayName } from '../../lib/collections/users/helpers';
import { appendToSunshineNotes } from '../users/sunshineNotes';
import { accessFilterMultiple, accessFilterSingle } from '../../lib/utils/schemaUtils';
import { approveUnreviewedSubmissions } from '../callbacks/userCallbackFunctions';
import { createAutomatedContentEvaluation, getPangramEvaluationForText, rerunLlmCheck } from '../collections/automatedContentEvaluations/helpers';
import type { PangramModel } from '../../lib/collections/automatedContentEvaluations/constants';
import { sanitize } from '@/lib/utils/sanitize';
import { POTENTIAL_TARGETED_DOWNVOTING } from '@/lib/collections/moderatorActions/constants';

const MODERATION_TEMPLATE_USAGE_WINDOW_DAYS = 90;
const TARGETED_DOWNVOTING_BURST_LOOKBACK_MINUTES = 5;
const TARGETED_DOWNVOTING_CONTEXT_HOURS = 24;

export const moderationGqlTypeDefs = gql`
  type ModeratorIPAddressInfo {
    ip: String!
    userIds: [String!]!
  }
  
  type PangramTextEvaluationResult {
    analyzedText: String!
    pangramApiVersion: String!
    pangramScore: Float!
    pangramMaxScore: Float
    pangramPrediction: String
    pangramWindowScores: [PangramWindowScore!]
  }

  enum PangramModel {
    pangram3
    pangram4
  }
  
  enum ContentCollectionName {
    Posts
    Comments
  }

  type SupermodQueueChange {
    documentId: String!
    moderatorName: String!
    lastChangedAt: Date!
  }

  type ModerationTemplateUsageCount {
    templateId: String!
    count: Int!
  }

  type TargetedDownvotingVote {
    votedAt: Date!
    voteType: String!
    collectionName: String!
    retracted: Boolean!
    contentAgeDays: Int
  }

  type TargetedDownvotingSummary {
    flaggedAt: Date!
    votes: [TargetedDownvotingVote!]!
    distinctPostCount: Int!
    lifetimeUpvoteCount: Int!
    lifetimeDownvoteCount: Int!
  }

  extend type Query {
    moderatorViewIPAddress(ipAddress: String!): ModeratorIPAddressInfo
    targetedDownvotingSummary(moderatorActionId: String!): TargetedDownvotingSummary
    supermodQueueChanges(userIds: [String!]!, postIds: [String!]!, since: Date!): [SupermodQueueChange!]!
    supermodQueueSnapshotTime: Date!
    supermodQueueUsers(limit: Int!, offset: Int = 0): MultiUserOutput!
    moderationTemplateUsageCounts: [ModerationTemplateUsageCount!]!
  }

  input ModerationContentRejectionInput {
    documentId: String!
    collectionName: ContentCollectionName!
    reason: String!
    templateIds: [String!]
  }

  input ModerationMessageInput {
    conversationId: String
    contents: CreateRevisionDataInput!
    noEmail: Boolean
  }

  input CompleteUserModerationInput {
    operationId: String!
    userId: String!
    rejection: ModerationContentRejectionInput
    message: ModerationMessageInput
    disablePermissions: Boolean!
    rateLimits: [CreateUserRateLimitDataInput!]!
    rejectAll: Boolean!
    removeFromQueue: Boolean!
  }

  type CompleteUserModerationResult {
    user: User!
    rejectedPosts: [Post!]!
    rejectedComments: [Comment!]!
    message: Message
  }

  extend type Mutation {
    completeUserModeration(input: CompleteUserModerationInput!): CompleteUserModerationResult!
    lockThread(commentId: String!, until: String): Boolean!
    unlockThread(commentId: String!): Boolean!
    rejectContentAndRemoveUserFromQueue(userId: String!, documentId: String!, collectionName: ContentCollectionName!, rejectedReason: String!, messageContent: String): Boolean!
    approveUserCurrentContentOnly(userId: String!): Boolean!
    rerunLlmCheck(documentId: String!, collectionName: ContentCollectionName!): AutomatedContentEvaluation!
    runLlmCheckForDocument(documentId: String!, collectionName: ContentCollectionName!): AutomatedContentEvaluation!
    runPangramOnText(text: String!, model: PangramModel): PangramTextEvaluationResult!
    unlistLlmPost(postId: String!, modCommentHtml: String!): Boolean!
    addModeratorNote(userId: String!, note: String!): User
    recordModerationTemplatesUsed(templateIds: [String!]!, documentId: String!, collectionName: ContentCollectionName!): Boolean!
  }
`

export const moderationGqlMutations = {
  async lockThread(_root: void, args: {commentId: string, until?: string}, context: ResolverContext) {
    const { currentUser } = context;
    if (!userIsAdminOrMod(currentUser)) {
      throw new Error("Only admins and moderators can lock or unlock threads");
    }
    
    // Get a list of all comments nested under this one, recursively
    const rootComment = await Comments.findOne({_id: args.commentId});
    if (!rootComment) {
      throw new Error("Invalid comment ID for lockThread");
    }
    const commentsInThread: DbComment[] = await getCommentSubtree(rootComment);
    
    const farFuture = moment().add(1000, 'years').toDate();
    const expiryDate = args.until
      ? moment(args.until).toDate()
      : farFuture;
    
    // Mark them all as replies-locked
    await Promise.all(commentsInThread.map(async (comment) => {
      await updateComment({
        data: {
          repliesBlockedUntil: expiryDate,
        }, selector: { _id: comment._id }
      }, context);
    }));
    
    return true;
  },
  async unlockThread(_root: void, args: {commentId: string}, context: ResolverContext) {
    const { currentUser } = context;
    if (!userIsAdminOrMod(currentUser)) {
      throw new Error("Only admins and moderators can lock or unlock threads");
    }
    
    // Check whether this comment has a parent (or other ancestors) that are also
    // locked. If so, climb the tree first, so that thread-unlocking something
    // that wasn't the root of the thread-lock will get the whole thread.
    const startComment = await Comments.findOne({_id: args.commentId});
    if (!startComment) {
      throw new Error("Invalid comment ID for unlockThread");
    }
    let rootOfLocking = startComment;
    while (rootOfLocking.parentCommentId) {
      const parentComment = await Comments.findOne({_id: rootOfLocking.parentCommentId});
      if (parentComment
        && parentComment._id!==rootOfLocking._id
        && parentComment.repliesBlockedUntil
        && startComment.repliesBlockedUntil
        && parentComment.repliesBlockedUntil.toISOString()===startComment.repliesBlockedUntil.toISOString()
      ) {
        rootOfLocking = parentComment;
      } else {
        break;
      }
    }

    // Get a list of all comments nested under this one, recursively
    const commentsInThread: DbComment[] = await getCommentSubtree(rootOfLocking);

    // Unmark them all as replies-locked
    await Promise.all(commentsInThread.map(async (comment) => {
      await updateComment({ data: { repliesBlockedUntil: null }, selector: { _id: comment._id } }, context);
    }));

    return true;
  },
  async completeUserModeration(_root: void, { input }: { input: UserModerationOptions }, context: ResolverContext) {
    const result = await completeUserModeration(input, context);
    return {
      user: await accessFilterSingle(context.currentUser, 'Users', result.user, context),
      rejectedPosts: await accessFilterMultiple(context.currentUser, 'Posts', result.rejectedPosts, context),
      rejectedComments: await accessFilterMultiple(context.currentUser, 'Comments', result.rejectedComments, context),
      message: result.message ? await accessFilterSingle(context.currentUser, 'Messages', result.message, context) : null,
    };
  },
  async rejectContentAndRemoveUserFromQueue(_root: void, args: {userId: string, documentId: string, collectionName: ContentCollectionName, rejectedReason: string, messageContent?: string}, context: ResolverContext) {
    const { currentUser } = context;
    if (!currentUser || !userIsAdminOrMod(currentUser)) throw new Error('Only moderators can reject content');
    const operationId = createHash('sha256').update(JSON.stringify([currentUser._id, args])).digest('hex').slice(0, 27);
    await completeUserModeration({
      operationId,
      userId: args.userId,
      rejection: { documentId: args.documentId, collectionName: args.collectionName, reason: args.rejectedReason },
      message: args.messageContent ? { contents: { originalContents: { type: 'html', data: args.messageContent } }, noEmail: false } : undefined,
      disablePermissions: !!args.messageContent,
      rateLimits: [],
      rejectAll: false,
      removeFromQueue: true,
    }, context);
    return true;
  },
  async approveUserCurrentContentOnly(_root: void, args: {userId: string}, context: ResolverContext) {
    const { currentUser } = context;
    if (!currentUser || !userIsAdminOrMod(currentUser)) {
      throw new Error("Only admins and moderators can approve users");
    }

    const { userId } = args;

    const user = await Users.findOne(userId);
    if (!user) {
      throw new Error("Invalid user ID");
    }

    // Approve existing content but don't set reviewedByUserId so future content still needs review
    await approveUnreviewedSubmissions(userId, context);

    await updateUser({
      data: {
        sunshineFlagged: false,
        reviewedByUserId: null,
        reviewedAt: new Date(),
        needsReview: false,
        snoozedUntilContentCount: null,
      },
      selector: { _id: userId }
    }, context);
    await appendToSunshineNotes({
      moderatedUserId: userId,
      adminName: currentUser.displayName,
      text: 'Approved current content only (future content will need review)',
      context,
    });

    return true;
  },
  async rerunLlmCheck(_root: void, args: { documentId: string, collectionName: ContentCollectionName }, context: ResolverContext) {
    const { currentUser } = context;
    if (!currentUser || !userIsAdminOrMod(currentUser)) {
      throw new Error("Only admins and moderators can rerun LLM detection checks");
    }

    const { documentId, collectionName } = args;
    return await rerunLlmCheck(documentId, collectionName, context);
  },
  async runLlmCheckForDocument(_root: void, args: { documentId: string, collectionName: ContentCollectionName }, context: ResolverContext) {
    const { currentUser, Posts, Comments, Revisions, AutomatedContentEvaluations } = context;
    if (!currentUser || !userIsAdminOrMod(currentUser)) {
      throw new Error("Only admins and moderators can run LLM checks");
    }

    const { documentId, collectionName } = args;

    let contentsLatest: string | null = null;

    if (collectionName === "Posts") {
      const post = await Posts.findOne({ _id: documentId });
      if (!post) {
        throw new Error("Post not found");
      }
      contentsLatest = post.contents_latest;
    } else {
      const comment = await Comments.findOne({ _id: documentId });
      if (!comment) {
        throw new Error("Comment not found");
      }
      contentsLatest = comment.contents_latest;
    }
  
    // Get the latest published revision
    const revision = contentsLatest
      ? await Revisions.findOne({ _id: contentsLatest })
      : null;
  
    if (!revision) {
      throw new Error(`No published revision found for ${collectionName === "Posts" ? "post" : "comment"}`);
    }
  
    const existingAce = await AutomatedContentEvaluations.findOne({ revisionId: revision._id });
    if (existingAce) {
      throw new Error(`An automated content evaluation already exists for this ${collectionName === "Posts" ? "post" : "comment"}. Use rerunLlmCheck to update it.`);
    }
  
    const aceId = await createAutomatedContentEvaluation(revision, context, { autoreject: false });
    if (!aceId) {
      throw new Error("Failed to create automated content evaluation");
    }
  
    const ace = await AutomatedContentEvaluations.findOne({ _id: aceId });
    if (!ace) {
      throw new Error("Failed to fetch created automated content evaluation");
    }

    return ace;
  },
  async runPangramOnText(_root: void, args: { text: string, model?: PangramModel | null }, context: ResolverContext) {
    const { currentUser } = context;
    if (!currentUser || !userIsAdminOrMod(currentUser)) {
      throw new Error("Only admins and moderators can run Pangram checks");
    }

    const trimmed = args.text.trim();
    if (!trimmed) {
      throw new Error("Text is required");
    }

    return await getPangramEvaluationForText(trimmed, args.model ?? undefined);
  },
  async unlistLlmPost(_root: void, args: {postId: string, modCommentHtml: string}, context: ResolverContext) {
    const { currentUser } = context;
    if (!userIsAdmin(currentUser)) {
      throw new Error("Only admins can unlist posts due to LLM policy violations");
    }

    const { postId, modCommentHtml } = args;

    const post = await Posts.findOne(postId);
    if (!post) {
      throw new Error("Invalid post ID");
    }

    const user = await Users.findOne(post.userId);
    if (!user) {
      throw new Error("Post author not found");
    }

    // Unlist the post
    await updatePost({
      data: { unlisted: true },
      selector: { _id: postId }
    }, context);

    // Post a moderator comment on the post
    await createComment({
      data: {
        postId,
        contents: {
          originalContents: {
            type: "html",
            // An admin's html isn't sanitized when saved, but this is a
            // template filled in with the post author's name, not html the
            // admin wrote.
            data: sanitize(modCommentHtml),
          }
        },
        moderatorHat: true,
      }
    }, context);

    // Unapprove the user so future content needs review
    await updateUser({
      data: {
        reviewedByUserId: null,
        reviewedAt: user.reviewedAt ? new Date() : null,
        needsReview: true,
      },
      selector: { _id: user._id }
    }, context);
    await appendToSunshineNotes({
      moderatedUserId: user._id,
      adminName: currentUser.displayName,
      text: 'LLM policy violation - unapproved user, unlisted post',
      context,
    });

    return true;
  },
  async addModeratorNote(_root: void, args: {userId: string, note: string}, context: ResolverContext) {
    const { currentUser } = context;
    if (!currentUser || !userIsAdminOrMod(currentUser)) {
      throw new Error("Only admins and moderators can add moderator notes");
    }

    const note = args.note.trim();
    if (!note) {
      throw new Error("Note is required");
    }

    const updatedUser = await appendToSunshineNotes({
      moderatedUserId: args.userId,
      adminName: currentUser.displayName,
      text: note,
      context,
    });
    return accessFilterSingle(currentUser, 'Users', updatedUser, context);
  },
  async recordModerationTemplatesUsed(_root: void, args: { templateIds: string[], documentId: string, collectionName: ContentCollectionName }, context: ResolverContext) {
    const { currentUser, ModerationTemplates } = context;
    if (!currentUser || !userIsAdminOrMod(currentUser)) {
      throw new Error("Only admins and moderators can record moderation template usage");
    }

    const { templateIds, documentId, collectionName } = args;
    const templates = await ModerationTemplates.find({ _id: { $in: uniq(templateIds) } }, {}, { _id: 1 }).fetch();

    await Promise.all(templates.map(template => recordModerationTemplateUsage({ templateId: template._id, documentId, collectionName }, context)));

    return true;
  },
}

const MAX_QUEUE_CHANGE_DOCUMENT_IDS = 1000;

export const moderationGqlQueries = {
  async supermodQueueUsers(_root: void, { limit, offset = 0 }: { limit: number, offset?: number }, context: ResolverContext) {
    if (!userIsAdminOrMod(context.currentUser)) throw new Error("Only admins and moderators can read the moderation queue");
    if (limit < 1 || offset < 0) throw new Error("Queue limit must be positive and offset must not be negative");
    const queue = await getReviewQueueUsers(context);
    const page = queue.slice(offset, offset + Math.min(limit, maxDocumentsPerRequestSetting.get(context)));
    const users = await loadByIds(context, "Users", page.map(user => user._id));
    return {
      results: await accessFilterMultiple(context.currentUser, "Users", users, context),
      totalCount: queue.length,
    };
  },
  async moderatorViewIPAddress(_root: void, args: {ipAddress: string}, context: ResolverContext) {
    const { currentUser } = context;
    const { ipAddress } = args;
    if (!currentUser || !currentUser.isAdmin)
      throw new Error("Only admins can see IP address information");

    const loginEvents = await LWEvents.find({
      name: "login",
      "properties.ip": ipAddress,
    }, {limit: 100}).fetch();

    const userIds = uniq(loginEvents.map(loginEvent => loginEvent.userId));
    return {
      ip: ipAddress,
      userIds,
    };
  },
  async supermodQueueChanges(_root: void, { userIds, postIds, since }: { userIds: string[], postIds: string[], since: Date }, context: ResolverContext) {
    const { currentUser } = context;
    if (!currentUser || !userIsAdminOrMod(currentUser)) {
      throw new Error("Only admins and moderators can see moderation queue changes");
    }
    if (userIds.length + postIds.length > MAX_QUEUE_CHANGE_DOCUMENT_IDS) {
      throw new Error(`supermodQueueChanges accepts at most ${MAX_QUEUE_CHANGE_DOCUMENT_IDS} user and post IDs`);
    }
    if (userIds.length + postIds.length === 0) return [];

    const changes = await context.repos.fieldChanges.getModerationRecordChanges({ userIds, postIds, since, excludeActorId: currentUser._id });

    // Authors editing their own posts, comments and profiles also produce FieldChanges, so only count moderators
    const actorIds = uniq(changes.map(change => change.actorId));
    if (actorIds.length === 0) return [];
    const actors = await Users.find({ _id: { $in: actorIds } }, {
      projection: { _id: 1, isAdmin: 1, groups: 1, displayName: 1, username: 1, fullName: 1 },
    }).fetch();
    const moderatorsById = new Map(actors.filter(userIsAdminOrMod).map(user => [user._id, user]));

    const moderatorChanges = changes.flatMap(change => {
      const moderator = moderatorsById.get(change.actorId);
      return moderator ? [{ ...change, moderator }] : [];
    });
    return Object.values(groupBy(moderatorChanges, change => `${change.recordId}:${change.moderator._id}`)).map(group => {
      const latest = group.reduce((a, b) => b.createdAt > a.createdAt ? b : a);
      return {
        documentId: latest.recordId,
        moderatorName: userGetDisplayName(latest.moderator, context.forumType),
        lastChangedAt: latest.createdAt,
      };
    });
  },
  async targetedDownvotingSummary(_root: void, { moderatorActionId }: { moderatorActionId: string }, context: ResolverContext) {
    if (!userIsAdminOrMod(context.currentUser)) {
      throw new Error("Only admins and moderators can see targeted downvoting summaries");
    }
    const moderatorAction = await context.ModeratorActions.findOne({ _id: moderatorActionId });
    if (!moderatorAction) throw new Error("Moderator action not found");
    if (moderatorAction.type !== POTENTIAL_TARGETED_DOWNVOTING) {
      throw new Error("Moderator action is not a targeted downvoting flag");
    }

    const flaggedAt = moderatorAction.createdAt;
    const voterId = moderatorAction.userId;
    const authorId = await context.repos.votes.getMostDownvotedAuthorInWindow({
      voterId,
      after: moment(flaggedAt).subtract(TARGETED_DOWNVOTING_BURST_LOOKBACK_MINUTES, 'minutes').toDate(),
      before: moment(flaggedAt).add(1, 'minute').toDate(),
    });
    if (!authorId) return null;

    const [votes, { upvoteCount, downvoteCount }] = await Promise.all([
      context.repos.votes.getVotesByUserOnAuthorInWindow({
        voterId,
        authorId,
        after: moment(flaggedAt).subtract(TARGETED_DOWNVOTING_CONTEXT_HOURS, 'hours').toDate(),
        before: moment(flaggedAt).add(TARGETED_DOWNVOTING_CONTEXT_HOURS, 'hours').toDate(),
      }),
      context.repos.votes.getLifetimeVoteCountsByUserOnAuthor({ voterId, authorId }),
    ]);

    return {
      flaggedAt,
      votes: votes.map(vote => ({
        votedAt: vote.votedAt,
        voteType: vote.voteType,
        collectionName: vote.collectionName,
        retracted: vote.cancelled,
        contentAgeDays: vote.contentPostedAt && moment(vote.votedAt).diff(vote.contentPostedAt, 'days'),
      })),
      distinctPostCount: uniq(votes.flatMap(vote => vote.postId ? [vote.postId] : [])).length,
      lifetimeUpvoteCount: upvoteCount,
      lifetimeDownvoteCount: downvoteCount,
    };
  },
  supermodQueueSnapshotTime() {
    return new Date();
  },
  async moderationTemplateUsageCounts(_root: void, _args: {}, context: ResolverContext) {
    const { currentUser, LWEvents } = context;
    if (!userIsAdminOrMod(currentUser)) {
      throw new Error("Only admins and moderators can see moderation template usage");
    }

    const since = moment().subtract(MODERATION_TEMPLATE_USAGE_WINDOW_DAYS, 'days').toDate();
    const events = await LWEvents.find({
      name: MODERATION_TEMPLATE_USED_EVENT,
      createdAt: { $gt: since },
      documentId: { $ne: null },
    }, {}, { _id: 0, documentId: 1 }).fetch();

    return Object.entries(countBy(events, event => event.documentId)).map(([templateId, count]) => ({ templateId, count }));
  },
}
