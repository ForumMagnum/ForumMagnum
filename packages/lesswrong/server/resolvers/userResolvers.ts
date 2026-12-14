import { slugify } from '@/lib/utils/slugify';
import pick from 'lodash/pick';
import SimpleSchema from '@/lib/utils/simpleSchema';
import { getUserEmail, userCanEditUser } from "../../lib/collections/users/helpers";

import { userIsAdmin, userIsAdminOrMod } from '../../lib/vulcan-users/permissions';
import Users from '../../server/collections/users/collection';
import { userFindOneByEmail } from "../commonQueries";
import UsersRepo from '../repos/UsersRepo';
import { createPaginatedResolver } from './paginatedResolver';
import { getUnusedSlugByCollectionName } from '../utils/slugUtil';
import gql from 'graphql-tag';
import { updateUser } from '../collections/users/mutations';
import { eraseUserContent } from '../users/eraseUserContent';
import { accessFilterSingle, accessFilterMultiple } from '@/lib/utils/schemaUtils';
import { backgroundTask } from '../utils/backgroundTask';
import { invalidateLoginTokensFor } from '../vulcan-lib/apollo-server/authentication';
import { mergeAccounts } from '../scripts/mergeAccounts';

type NewUserUpdates = {
  username: string
  email?: string
  subscribeToDigest: boolean
  acceptedTos: boolean
}

const {Query: suggestedFeedQuery, typeDefs: suggestedFeedTypeDefs} = createPaginatedResolver({
  name: "SuggestedFeedSubscriptionUsers",
  graphQLType: "User",
  callback: async (
    context: ResolverContext,
    limit: number,
  ): Promise<DbUser[]> => {
    const {currentUser, clientId} = context;

    if (currentUser) {
      return await context.repos.users.getSubscriptionFeedSuggestedUsersForLoggedIn(currentUser._id, limit);
    } else {
      return await context.repos.users.getSubscriptionFeedSuggestedUsersForLoggedOut(clientId, limit);
    }
  }
});

// TODO: Remove this after ~3 days from deployment (added for backwards compatibility on 2025-09-24)
// This is the old query that older clients may still be using
// Client code has been migrated to use SuggestedFeedSubscriptionUsers instead
const {Query: suggestedTopActiveUsersQuery, typeDefs: suggestedTopActiveUsersTypeDefs} = createPaginatedResolver({
  name: "SuggestedTopActiveUsers",
  graphQLType: "User",
  callback: async (
    context: ResolverContext,
    limit: number,
  ): Promise<DbUser[]> => {
    // Use the same logic as the new unified query for logged-out users
    const {clientId} = context;
    return await context.repos.users.getSubscriptionFeedSuggestedUsersForLoggedOut(clientId ?? null, limit);
  }
});

export const graphqlTypeDefs = gql`
  type CommentCountTag {
    name: String!
    comment_count: Int!
  }
  type TopCommentedTagUser {
    _id: ID!
    username: String!
    displayName: String!
    total_power: Float!
    tag_comment_counts: [CommentCountTag!]!
  }
  type UpvotedUser {
    _id: ID!
    username: String!
    displayName: String!
    total_power: Float!
    power_values: String!
    vote_counts: Int!
    total_agreement: Float!
    agreement_values: String!
    recently_active_matchmaking: Boolean!
  }
  type UserDialogueUsefulData {
    dialogueUsers: [User]
    topUsers: [UpvotedUser]
    activeDialogueMatchSeekers: [User]
  }
  type NewUserCompletedProfile {
    username: String,
    slug: String,
    displayName: String,
    usernameUnset: Boolean
  }
  type UserCoreTagReads {
    tagId: String!,
    userReadCount: Int!
  }
  type MergeAccountsFailure {
    stage: String!
    message: String!
    collectionName: String
    documentId: String
  }
  type MergeAccountsResult {
    completed: Boolean!
    success: Boolean!
    failures: [MergeAccountsFailure!]!
  }

  extend type Mutation {
    NewUserCompleteProfile(username: String!, subscribeToDigest: Boolean!, email: String, acceptedTos: Boolean): NewUserCompletedProfile
    UserExpandFrontpageSection(section: String!, expanded: Boolean!): Boolean
    UserUpdateSubforumMembership(tagId: String!, member: Boolean!): User
    karmaChangesChecked(startDate: Date, endDate: Date): Boolean!
    SoftDeleteUser(userId: String!): Boolean!
    EraseUserContent(userId: String!): Boolean!
    MergeAccounts(sourceUserId: String!, targetUserId: String!, dryRun: Boolean!): MergeAccountsResult!
  }

  extend type Query {
    UserReadsPerCoreTag(userId: String!): [UserCoreTagReads!]!
    GetRandomUser(userIsAuthor: String!): User
    IsDisplayNameTaken(displayName: String!): Boolean!
    UsersSearchForMerge(query: String!): [User!]!
    GetUserBySlug(slug: String!): User
    NetKarmaChangesForAuthorsOverPeriod(days: Int!, limit: Int!): [NetKarmaChangesForAuthorsOverPeriod!]!
    AirtableLeaderboards: [AirtableLeaderboardResult!]!
  }

  type NetKarmaChangesForAuthorsOverPeriod {
    userId: String,
    netKarma: Int
  }

  type AirtableLeaderboardResult {
    name: String!
    leaderboardAmount: Int
  }

  ${suggestedFeedTypeDefs}
  ${suggestedTopActiveUsersTypeDefs}
`

// Per-invocation time budget for the MergeAccounts mutation. The graphql
// route's maxDuration is 120s; this leaves headroom for request overhead and
// for the merge's non-interruptible tail steps (karma recompute etc).
const MERGE_ACCOUNTS_MUTATION_BUDGET_MS = 60 * 1000;

export const graphqlMutations = {
  async NewUserCompleteProfile(root: void, { username, email, subscribeToDigest, acceptedTos }: NewUserUpdates, context: ResolverContext) {
    const { currentUser } = context;
    if (!currentUser) {
      throw new Error('Cannot change username without being logged in')
    }

    // Only for new users. Existing users should need to contact support to
    // change their usernames
    if (!currentUser.usernameUnset) {
      throw new Error('Only new users can set their username this way')
    }
    // Check for uniqueness
    const existingUser = await Users.findOne({username})
    if (existingUser && existingUser._id !== currentUser._id) {
      throw new Error('Username already exists')
    }
    // Check for someone setting an email when they already have one
    if (email && getUserEmail(currentUser)) {
      throw new Error('You already have an email address')
    }
    // Check for email uniqueness
    if (email && await userFindOneByEmail(email)) {
      throw new Error('Email already taken')
    }
    // Check for valid email
    if (email && !SimpleSchema.RegEx.Email.test(email)) {
      throw new Error('Invalid email')
    }
    const updatedUser = await updateUser({
      data: {
        usernameUnset: false,
        username,
        displayName: username,
        slug: await getUnusedSlugByCollectionName("Users", slugify(username)),
        ...(email ? { email } : {}),
        acceptedTos,
      }, selector: { _id: currentUser._id }
    }, context);
    // Don't want to return the whole object without more permission checking
    return pick(updatedUser, 'username', 'slug', 'displayName', 'subscribedToCurated', 'usernameUnset')
  },
  async UserExpandFrontpageSection(
    _root: void,
    {section, expanded}: {section: string, expanded: boolean},
    {currentUser, repos}: ResolverContext,
  ) {
    if (!currentUser) {
      throw new Error("You must login to do this");
    }
    expanded = Boolean(expanded);
    await repos.users.setExpandFrontpageSection(currentUser._id, section, expanded);
    return expanded;
  },
  async UserUpdateSubforumMembership(root: void, { tagId, member }: {tagId: string, member: boolean}, context: ResolverContext) {
    const { currentUser } = context
    if (!currentUser) {
      throw new Error('Cannot join subforum without being logged in')
    }

    if ((member && currentUser.profileTagIds?.includes(tagId)) || (!member && !currentUser.profileTagIds?.includes(tagId))) {
      throw new Error(member ? 'User is aleady a member of this subforum' : 'User is not a member of this subforum so cannot leave')
    }

    const newProfileTagIds = member ? [...(currentUser.profileTagIds || []), tagId] : currentUser.profileTagIds?.filter(id => id !== tagId) || []
    const updatedUser = await updateUser({
      data: {
        profileTagIds: newProfileTagIds
      }, selector: { _id: currentUser._id }
    }, context)
    
    return updatedUser
  },
  async karmaChangesChecked(
    _root: void,
    {startDate, endDate}: {startDate?: Date | null, endDate?: Date | null},
    {currentUser, repos}: ResolverContext,
  ) {
    if (!currentUser) {
      throw new Error("You must login to do this");
    }

    await repos.users.markKarmaChangesChecked(currentUser._id, startDate, endDate);
    return true;
  },
  async SoftDeleteUser(_root: void, { userId }: { userId: string }, context: ResolverContext) {
    const { currentUser } = context;
    if (!userIsAdmin(currentUser)) {
      throw new Error("Only admins can soft-delete users");
    }
    const targetUser = await Users.findOne({ _id: userId });
    if (!targetUser) {
      throw new Error(`User not found: ${userId}`);
    }
    if (targetUser._id === currentUser._id) {
      throw new Error("Cannot soft-delete your own account");
    }
    const dateStr = new Date().toISOString().replace(/[:.]/g, "-");
    const deletedLabel = `deleted-${dateStr}`;
    const deletedSlug = await getUnusedSlugByCollectionName("Users", slugify(deletedLabel));
    await updateUser({
      selector: { _id: userId },
      data: {
        username: deletedLabel,
        displayName: deletedLabel,
        slug: deletedSlug,
        email: `${deletedLabel}@deleted.invalid`,
        emails: [],
        services: {},
        biography: null,
        biography_latest: null,
        deleted: true,
        fullName: null,
        previousDisplayName: null,
        profile: null,
        profileImageId: null,
        googleLocation: null,
        mongoLocation: null,
        location: null,
        mapLocation: null,
        mapLocationSet: false,
        mapMarkerText: null,
        htmlMapMarkerText: null,
        nearbyEventsNotificationsLocation: null,
        nearbyEventsNotificationsMongoLocation: null,
        website: null,
        linkedinProfileURL: null,
        facebookProfileURL: null,
        blueskyProfileURL: null,
        twitterProfileURL: null,
        twitterProfileURLAdmin: null,
        githubProfileURL: null,
        paymentEmail: null,
        paymentInfo: null,
        jobTitle: null,
        organization: null,
        careerStage: null,
      },
    }, context);
    // The slug callback preserves old slugs for redirects; clear them so the old username isn't discoverable
    await Users.rawUpdateOne({ _id: userId }, { $set: { oldSlugs: [] } });
    backgroundTask(invalidateLoginTokensFor(userId));
    return true;
  },
  async EraseUserContent(_root: void, { userId }: { userId: string }, context: ResolverContext) {
    const { currentUser } = context;
    if (!userIsAdmin(currentUser)) {
      throw new Error("Only admins can erase a user's content");
    }
    const targetUser = await Users.findOne({ _id: userId });
    if (!targetUser) {
      throw new Error(`User not found: ${userId}`);
    }
    await eraseUserContent(userId, context);
    await updateUser({ selector: { _id: userId }, data: { deleteContent: true } }, context);
    return true;
  },
  async MergeAccounts(
    _root: void,
    { sourceUserId, targetUserId, dryRun }: { sourceUserId: string, targetUserId: string, dryRun: boolean },
    context: ResolverContext,
  ) {
    const { currentUser } = context;
    if (!userIsAdmin(currentUser)) {
      throw new Error("Only admins can merge accounts");
    }
    if (sourceUserId === targetUserId) {
      throw new Error("Cannot merge an account into itself");
    }
    const [sourceUser, targetUser] = await Promise.all([
      Users.findOne({ _id: sourceUserId }),
      Users.findOne({ _id: targetUserId }),
    ]);
    if (!sourceUser) {
      throw new Error(`Source user not found: ${sourceUserId}`);
    }
    if (!targetUser) {
      throw new Error(`Target user not found: ${targetUserId}`);
    }
    // Real merges run with a time budget so that large accounts don't hit the
    // serverless function's duration limit (the graphql route allows 120s):
    // when the budget expires, mergeAccounts returns `completed: false` and
    // the client calls this mutation again to resume where it left off. Dry
    // runs only log per-collection counts, so they don't need a budget.
    const deadlineAt = dryRun ? undefined : Date.now() + MERGE_ACCOUNTS_MUTATION_BUDGET_MS;
    return await mergeAccounts({ sourceUserId, targetUserId, dryRun, deadlineAt });
  },
}

export const graphqlQueries = {
  async UserReadsPerCoreTag(root: void, {userId}: {userId: string}, context: ResolverContext) {
    const { currentUser } = context
    const user = await Users.findOne({_id: userId})

    // Must be logged in and have permission to view this user's data
    if (!userId || !currentUser || !user || !userCanEditUser(currentUser, user)) {
      throw new Error('Not authorized')
    }
    
    return context.repos.posts.getUserReadsPerCoreTag(userId)
  },
  async GetRandomUser(root: void, {userIsAuthor}: {userIsAuthor: 'optional'|'required'}, context: ResolverContext) {
    const { currentUser } = context
    if (!userIsAdminOrMod(currentUser)) {
      throw new Error('Must be an admin/mod to get a random user')
    }
    
    if (userIsAuthor === 'optional') {
      return new UsersRepo().getRandomActiveUser()
    } else if (userIsAuthor === 'required') {
      return new UsersRepo().getRandomActiveAuthor()
    } else {
      throw new Error('Invalid user type type')
    }
  },
  async IsDisplayNameTaken (
    _root: void,
    {displayName}: {displayName: string},
    context: ResolverContext,
  ) {
    const {currentUser} = context;
    if (!currentUser) {
      throw new Error("You must be logged in to do this");
    }
    const isTaken = await context.repos.users.isDisplayNameTaken({ displayName, currentUserId: currentUser._id });
    return isTaken;
  },
  async UsersSearchForMerge(
    _root: void,
    { query }: { query: string },
    context: ResolverContext,
  ) {
    const { currentUser } = context;
    if (!userIsAdmin(currentUser)) {
      throw new Error("Only admins can search for accounts to merge");
    }
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      return [];
    }
    const users = await context.repos.users.searchUsersForMerge(trimmedQuery, 20);
    return accessFilterMultiple(currentUser, 'Users', users, context);
  },
  ...suggestedFeedQuery,
  ...suggestedTopActiveUsersQuery,
  async GetUserBySlug(root: void, { slug }: { slug: string }, context: ResolverContext) {
    const { Users } = context;

    // Prefer an exact slug match; fall back to oldSlugs so links to a user's
    // settings page keep working after a displayName change alters their slug
    const userBySlug = await Users.findOne({ slug }) ?? await Users.findOne({ oldSlugs: slug });

    if (!userBySlug) {
      return null;
    }

    return accessFilterSingle(context.currentUser, 'Users', userBySlug, context);
  },
  async NetKarmaChangesForAuthorsOverPeriod(
    _root: void,
    {days, limit}: {days: number, limit: number},
    context: ResolverContext,
  ) {
    return await context.repos.votes.getNetKarmaChangesForAuthorsOverPeriod(days, limit);
  },
  async AirtableLeaderboards() {
    // If we have cached data
    if (airtableCache.data) {
      const isStale = Date.now() - airtableCache.timestamp > STALE_TIME_MS;

      // Start a background refresh if data is stale and no fetch is in progress
      if (isStale && !inFlightPromise) {
        backgroundTask(startAirtableFetch());
      }

      // Always return cached data (stale-while-revalidate pattern)
      return airtableCache.data;
    }

    // No cached data - wait for in-flight fetch or start a new one
    return inFlightPromise || startAirtableFetch();
  }
};

type AirtableLeaderboardResultType = {
  name: string;
  leaderboardAmount?: number;
};

async function fetchAirtableRecords(): Promise<AirtableLeaderboardResultType[]> {
  const baseId = "appUepxJdxacpehZz";
  const tableName = "Donors";
  const viewName = "LeaderBoard";

  const apiKey = (process.env.private_airtable_apiKey ?? null);
  if (!apiKey) {
    throw new Error("Can't fetch Airtable records without an API key");
  }

  const url = `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(tableName)}?view=${encodeURIComponent(viewName)}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Airtable API responded with status ${response.status} - ${response.statusText}`);
  }

  // The data returned by Airtable has a "records" array.
  // Each "record" has a "fields" object containing the columns we need.
  const data = await response.json();
  const records = data.records || [];

  const unpackArray = (value: any) => Array.isArray(value) ? value[0] : value;

  // Transform "records" into our AirtableLeaderboardResultType format
  return records.map((record: any) => {
    const name = unpackArray(record.fields?.["Leaderboard Display Name"]) ?? "Unknown";
    const amountStr = unpackArray(record.fields?.["Leaderboard Amount"]) ?? "";
    return {
      name,
      leaderboardAmount: amountStr === "" ? undefined : parseInt(amountStr, 10),
    };
  });
}

let airtableCache: {
  data?: AirtableLeaderboardResultType[];
  timestamp: number;
} = {
  data: undefined,
  timestamp: 0,
};

const startAirtableFetch = async () => {
  inFlightPromise = (async () => {
    try {
      const freshData = await fetchAirtableRecords();
      airtableCache.data = freshData;
      airtableCache.timestamp = Date.now();
      return freshData;
    } finally {
      inFlightPromise = null;
    }
  })();
  return inFlightPromise;
};

// We'll keep track of whether we have an in-flight promise so that we don't trigger multiple fetches simultaneously.
let inFlightPromise: Promise<AirtableLeaderboardResultType[]> | null = null;

// We'll consider data stale if it's older than 10 minutes.
const STALE_TIME_MS = 1000 * 60 * 10;
