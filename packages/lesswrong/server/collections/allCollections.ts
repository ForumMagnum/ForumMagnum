// Note: this file is modified by the `create-collection` codegen script.
// Keep that in mind if changing the structure.

// Helper imports
import { isAnyTest, isIntegrationTest, isMigrations } from '@/lib/executionEnvironment';
import sortBy from 'lodash/sortBy';
import type PgCollection from '../sql/PgCollection';

// Collection imports
import { AiDigestIssueGenerations } from './aiDigestIssueGenerations/collection';
import { AiDigestIssues } from './aiDigestIssues/collection';
import { AiDigestItemClicks } from './aiDigestItemClicks/collection';
import { AiDigestSchedules } from './aiDigestSchedules/collection';
import { ArbitalCaches } from './arbitalCache/collection';
import { ArbitalTagContentRels } from './arbitalTagContentRels/collection';
import { AutomatedContentEvaluations } from './automatedContentEvaluations/collection';
import { Bans } from './bans/collection';
import { Bookmarks } from './bookmarks/collection';
import { Books } from './books/collection';
import { Chapters } from './chapters/collection';
import { CkEditorUserSessions } from './ckEditorUserSessions/collection';
import { ClientIds } from './clientIds/collection';
import { Collections } from './collections/collection';
import { CommentEmbeddings } from './commentEmbeddings/collection';
import { CommentModeratorActions } from './commentModeratorActions/collection';
import { Comments } from './comments/collection';
import { ContentEmbeddingChunks } from './contentEmbeddingChunks/collection';
import { ContentEmbeddingDocuments } from './contentEmbeddingDocuments/collection';
import { Conversations } from './conversations/collection';
import { CronHistories } from './cronHistories/collection';
import { CurationEmails } from './curationEmails/collection';
import { CurationNotices } from './curationNotices/collection';
import { DatabaseMetadata } from './databaseMetadata/collection';
import { DebouncerEvents } from './debouncerEvents/collection';
import { DialogueChecks } from './dialogueChecks/collection';
import { DialogueMatchPreferences } from './dialogueMatchPreferences/collection';
import { ElicitQuestionPredictions } from './elicitQuestionPredictions/collection';
import { ElicitQuestions } from './elicitQuestions/collection';
import { EmailTokens } from './emailTokens/collection';
import { FieldChanges } from './fieldChanges/collection';
import { GoogleServiceAccountSessions } from './googleServiceAccountSessions/collection';
import { HomePageDesigns } from './homePageDesigns/collection';
import { IframeWidgetSrcdocs } from './iframeWidgetSrcdocs/collection';
import { Images } from './images/collection';
import { JargonTerms } from './jargonTerms/collection';
import { LegacyData } from './legacyData/collection';
import { LinkPreviewCaches } from './linkPreviewCaches/collection';
import { LlmConversations } from './llmConversations/collection';
import { LlmMessages } from './llmMessages/collection';
import { LlmRuns } from './llmRuns/collection';
import { LlmRunTranscriptEntries } from './llmRunTranscriptEntries/collection';
import { Localgroups } from './localgroups/collection';
import { LoginTokens } from './loginTokens/collection';
import { LWEvents } from './lwevents/collection';
import { ManifoldProbabilitiesCaches } from './manifoldProbabilitiesCaches/collection';
import { MailgunValidations } from './mailgunValidations/collection';
import { Messages } from './messages/collection';
import { Migrations } from './migrations/collection';
import { ModerationTemplates } from './moderationTemplates/collection';
import { ModeratorActions } from './moderatorActions/collection';
import { MultiDocuments } from './multiDocuments/collection';
import { NarrationEpisodeChapters } from './narrationEpisodeChapters/collection';
import { NarrationEpisodeLegacyGuids } from './narrationEpisodeLegacyGuids/collection';
import { NarrationEpisodes } from './narrationEpisodes/collection';
import { NarrationImageDescriptions } from './narrationImageDescriptions/collection';
import { NarrationRecordingAlignments } from './narrationRecordingAlignments/collection';
import { NarrationRecordings } from './narrationRecordings/collection';
import { NarrationScripts } from './narrationScripts/collection';
import { NarrationSegmentAudios } from './narrationSegmentAudios/collection';
import { NarrationSegments } from './narrationSegments/collection';
import { Notifications } from './notifications/collection';
import { OAuthAccessTokens } from './oAuthAccessTokens/collection';
import { OAuthAuthorizationCodes } from './oAuthAuthorizationCodes/collection';
import { OAuthClients } from './oAuthClients/collection';
import { PetrovDayActions } from './petrovDayActions/collection';
import { PetrovDayLaunchs } from './petrovDayLaunchs/collection';
import { PodcastEpisodes } from './podcastEpisodes/collection';
import { Podcasts } from './podcasts/collection';
import { PostEmbeddings } from './postEmbeddings/collection';
import { PostPreviews } from './postPreviews/collection';
import { PostRecommendations } from './postRecommendations/collection';
import { PostRelations } from './postRelations/collection';
import { PostSummaries } from './postSummaries/collection';
import { PostViewTimes } from './postViewTimes/collection';
import { PostViews } from './postViews/collection';
import { Posts } from './posts/collection';
import { ReadStatuses } from './readStatus/collection';
import { RejectionAppeals } from './rejectionAppeals/collection';
import { ResearchConversationEvents } from './researchConversationEvents/collection';
import { ResearchConversations } from './researchConversations/collection';
import { ResearchDocuments } from './researchDocuments/collection';
import { ResearchEnvironments } from './researchEnvironments/collection';
import { ResearchProjects } from './researchProjects/collection';
import { ResearchSandboxSessions } from './researchSandboxSessions/collection';
import { RecommendationsCaches } from './recommendationsCaches/collection';
import { Reports } from './reports/collection';
import { ReviewVotes } from './reviewVotes/collection';
import { ReviewWinnerArts } from './reviewWinnerArts/collection';
import { ReviewWinners } from './reviewWinners/collection';
import { RevisionHtmlHeads } from './revisionHtmlHeads/collection';
import { RevisionOriginalContents } from './revisionOriginalContents/collection';
import { Revisions } from './revisions/collection';
import { RSSFeeds } from './rssfeeds/collection';
import { SandboxBaselineSnapshots } from './sandboxBaselineSnapshots/collection';
import { Sequences } from './sequences/collection';
import { Sessions } from './sessions/collection';
import { SideCommentCaches } from './sideCommentCaches/collection';
import { SplashArtCoordinates } from './splashArtCoordinates/collection';
import { Spotlights } from './spotlights/collection';
import { Subscriptions } from './subscriptions/collection';
import { TagFlags } from './tagFlags/collection';
import { TagRels } from './tagRels/collection';
import { Tags } from './tags/collection';
import { Tweets } from './tweets/collection';
import { TypingIndicators } from './typingIndicators/collection';
import { TypoSuggestions } from './typoSuggestions/collection';
import { UltraFeedEvents } from './ultraFeedEvents/collection';
import { UserMostValuablePosts } from './userMostValuablePosts/collection';
import { UserRateLimits } from './userRateLimits/collection';
import { UserTagRels } from './userTagRels/collection';
import { UserActivities } from './useractivities/collection';
import { Users } from './users/collection';
import { Votes } from './votes/collection';
import { YjsDocuments } from './yjsDocuments/collection';

function getTestCollections() {
  let testCollections: Record<never, never>;
  if (isAnyTest && !isIntegrationTest && !isMigrations) {
    ({ testCollections } = require('../sql/tests/testHelpers'));
  } else {
    testCollections = {};
  }
  return testCollections;
}

function getTestCollectionsByTypeName() {
  const testCollections = getTestCollections();
  return Object.fromEntries(Object.entries(testCollections).map(([, collection]) => [(collection as CollectionBase<AnyBecauseHard>).typeName, collection]));
}

// TODO: maybe put this behind a proxy like `getAllRepos` for performance?
const allCollections = {
  AiDigestIssueGenerations, AiDigestIssues, AiDigestItemClicks, AiDigestSchedules, ArbitalCaches, ArbitalTagContentRels, AutomatedContentEvaluations, Bans, Bookmarks, Books,
  Chapters, CkEditorUserSessions, ClientIds, Collections, CommentEmbeddings, CommentModeratorActions, Comments, ContentEmbeddingChunks, ContentEmbeddingDocuments, Conversations, CronHistories, CurationEmails,
  CurationNotices, DatabaseMetadata, DebouncerEvents, DialogueChecks, DialogueMatchPreferences, ElicitQuestionPredictions, ElicitQuestions, EmailTokens, FieldChanges, GoogleServiceAccountSessions,
  HomePageDesigns, IframeWidgetSrcdocs, Images, JargonTerms, LWEvents, LegacyData, LinkPreviewCaches, LlmConversations, LlmMessages, LlmRunTranscriptEntries,
  LlmRuns, Localgroups, LoginTokens, MailgunValidations, ManifoldProbabilitiesCaches, Messages, Migrations, ModerationTemplates, ModeratorActions, MultiDocuments,
  NarrationEpisodeChapters, NarrationEpisodeLegacyGuids, NarrationEpisodes, NarrationImageDescriptions, NarrationRecordingAlignments, NarrationRecordings, NarrationScripts, NarrationSegmentAudios, NarrationSegments, Notifications,
  OAuthAccessTokens, OAuthAuthorizationCodes, OAuthClients, PetrovDayActions, PetrovDayLaunchs, PodcastEpisodes, Podcasts, PostEmbeddings, PostPreviews, PostRecommendations,
  PostRelations, PostSummaries, PostViewTimes, PostViews, Posts, RSSFeeds, ReadStatuses, RecommendationsCaches, RejectionAppeals, Reports,
  ResearchConversationEvents, ResearchConversations, ResearchDocuments, ResearchEnvironments, ResearchProjects, ResearchSandboxSessions, ReviewVotes, ReviewWinnerArts, ReviewWinners, RevisionHtmlHeads, RevisionOriginalContents,
  Revisions, SandboxBaselineSnapshots, Sequences, Sessions, SideCommentCaches, SplashArtCoordinates, Spotlights, Subscriptions, TagFlags, TagRels,
  Tags, Tweets, TypingIndicators, TypoSuggestions, UltraFeedEvents, UserActivities, UserMostValuablePosts, UserRateLimits, UserTagRels, Users,
  Votes, YjsDocuments
} satisfies Record<CollectionNameString, CollectionBase<CollectionNameString>>;

const collectionsByLowercaseName = Object.fromEntries(
  Object.values(allCollections).map((collection) => [collection.collectionName.toLowerCase(), collection]),
);

const collectionsByTypeName = Object.fromEntries(
  Object.values(allCollections).map((collection) => [collection.typeName, collection]),
);

export function getCollection<N extends CollectionNameString>(name: N): PgCollection<N> {
  const collectionsWithTestCollections = { ...allCollections, ...getTestCollections() };
  return collectionsWithTestCollections[name] as unknown as PgCollection<N>;
}

export function getAllCollections(): Array<CollectionBase<CollectionNameString>> {
  const collectionsWithTestCollections = { ...allCollections, ...getTestCollections() };
  return sortBy(Object.values(collectionsWithTestCollections), (c) => c.collectionName);
}

export function getAllNonTestCollectionsByName() {
  return allCollections;
}

export function getAllCollectionsByName() {
  const collectionsWithTestCollections = { ...allCollections, ...getTestCollections() };
  return collectionsWithTestCollections;
}

export function getCollectionByTypeName(typeName: string): CollectionBase<AnyBecauseHard> {
  const collectionsWithTestCollectionsByTypeName = { ...collectionsByTypeName, ...getTestCollectionsByTypeName() };
  const collection = collectionsWithTestCollectionsByTypeName[typeName] as CollectionBase<AnyBecauseHard>;
  if (!collection) {
    throw new Error(`Invalid typeName: ${typeName}`);
  }
  return collection;
}

export function getVoteableCollections(): CollectionBase<VoteableCollectionName>[] {
  return getAllCollections().filter((c): c is CollectionBase<VoteableCollectionName> => c.isVoteable());
}

export function isValidCollectionName(name: string): name is CollectionNameString {
  if (name in allCollections)
    return true;
  // Case-insensitive search fallback, similar to getCollection.
  return !!getAllCollections().find(
    (collection) => name === collection.collectionName || name === collection.collectionName.toLowerCase()
  );
};
