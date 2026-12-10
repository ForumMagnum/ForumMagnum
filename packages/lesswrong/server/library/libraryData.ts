import groupBy from "lodash/groupBy";
import keyBy from "lodash/keyBy";
import uniq from "lodash/uniq";
import { SequencesViews } from "@/lib/collections/sequences/views";
import { getPlaintextDescription } from "@/lib/collections/revisions/mainTextFilter";
import {
  LIBRARY_MIN_KARMA,
  type LibraryAllPosts,
  type LibraryAuthor,
  type LibraryCollection,
  type LibraryData,
  type LibraryPost,
  type LibraryReviewWinner,
  type LibrarySequence,
  type LibraryTag,
} from "@/lib/library/libraryTypes";
import { SwrCache } from "@/lib/utils/swrCache";
import { viewTermsToQuery } from "@/lib/utils/viewUtils";
import type { LibraryPostRow } from "@/server/repos/PostsRepo";
import { getReviewWinnerArtCoordinates } from "@/server/review/splashArtCoordinatesCache";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";

const CORE_COLLECTION_SLUGS = ["rationality", "hpmor", "codex"];
const MAX_TAGS_PER_POST = 5;
const DESCRIPTION_MAX_LENGTH = 400;
const CACHE_EXPIRY_MS = 60 * 60 * 1000;

const sequenceProjection = {
  _id: 1,
  title: 1,
  userId: 1,
  canonicalCollectionSlug: 1,
  gridImageId: 1,
  bannerImageId: 1,
  contents: 1,
} as const;

type LibrarySequenceRow = Pick<DbSequence, keyof typeof sequenceProjection>;
type LibraryChapterRow = Pick<DbChapter, "sequenceId" | "title" | "postIds">;

interface SequenceWithKind {
  sequence: LibrarySequenceRow;
  kind: LibrarySequence["kind"];
}

interface CoreCollections {
  collections: LibraryCollection[];
  bookSequenceIds: string[];
}

interface AuthorsAndTags {
  users: Record<string, LibraryAuthor>;
  tags: Record<string, LibraryTag>;
}

async function findSequencesInView(
  view: "curatedSequences" | "communitySequences",
  context: ResolverContext,
): Promise<LibrarySequenceRow[]> {
  const { selector, options } = await viewTermsToQuery(SequencesViews, { view }, undefined, context);
  return context.Sequences.find(selector, options, sequenceProjection).fetch();
}

async function findVisibleSequencesByIds(sequenceIds: string[], context: ResolverContext): Promise<LibrarySequenceRow[]> {
  const { selector } = await viewTermsToQuery(SequencesViews, { view: "default", sequenceIds }, undefined, context);
  return context.Sequences.find(
    { ...selector, isDeleted: false, draft: false },
    undefined,
    sequenceProjection,
  ).fetch();
}

async function getCoreCollections(context: ResolverContext): Promise<CoreCollections> {
  const collections = await context.Collections.find(
    { slug: { $in: CORE_COLLECTION_SLUGS } },
    undefined,
    { _id: 1, slug: 1, title: 1 },
  ).fetch();
  const books = await context.Books.find(
    { collectionId: { $in: collections.map((collection) => collection._id) } },
    { sort: { number: 1, createdAt: 1 } },
    { collectionId: 1, title: 1, sequenceIds: 1 },
  ).fetch();

  const coreCollections = CORE_COLLECTION_SLUGS.map((slug) => {
    const collection = collections.find((candidate) => candidate.slug === slug);
    if (!collection) {
      throw new Error(`Library: there is no collection with the slug "${slug}"`);
    }
    const collectionBooks = books
      .filter((book) => book.collectionId === collection._id)
      .map((book) => ({ title: book.title?.trim() ?? "", sequenceIds: book.sequenceIds }));
    return { slug, title: collection.title, books: collectionBooks };
  });

  return {
    collections: coreCollections,
    bookSequenceIds: uniq(books.flatMap((book) => book.sequenceIds)),
  };
}

function cutAtWordBoundary(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  const lastSpace = text.lastIndexOf(" ", maxLength);
  const cutAt = lastSpace > 0 ? lastSpace : maxLength;
  return `${text.slice(0, cutAt).trimEnd()}…`;
}

function getSequenceDescription(sequence: LibrarySequenceRow): string {
  const plaintext = getPlaintextDescription(sequence.contents?.html).replace(/\s+/g, " ").trim();
  return cutAtWordBoundary(plaintext, DESCRIPTION_MAX_LENGTH);
}

async function getAuthorsAndTags(
  posts: LibraryPostRow[],
  sequenceUserIds: string[],
  context: ResolverContext,
): Promise<AuthorsAndTags> {
  const userIds = uniq([...posts.flatMap((post) => post.userId ?? []), ...sequenceUserIds]);
  const tagIds = uniq(posts.flatMap((post) => post.tagIds));
  const [users, tags] = await Promise.all([
    context.Users.find(
      { _id: { $in: userIds }, deleted: false },
      undefined,
      { _id: 1, displayName: 1, slug: 1 },
    ).fetch(),
    context.Tags.find({ _id: { $in: tagIds } }, undefined, { _id: 1, name: 1, core: 1 }).fetch(),
  ]);
  return {
    users: Object.fromEntries(users.map((user) => [user._id, { displayName: user.displayName, slug: user.slug }])),
    tags: Object.fromEntries(tags.map((tag) => [tag._id, { name: tag.name, core: tag.core }])),
  };
}

function knownUserId(userId: string | null, users: Record<string, LibraryAuthor>): string | null {
  return userId && users[userId] ? userId : null;
}

function toLibraryPost(post: LibraryPostRow, users: Record<string, LibraryAuthor>): LibraryPost {
  return {
    ...post,
    postedAt: post.postedAt?.toISOString() ?? null,
    curatedDate: post.curatedDate?.toISOString() ?? null,
    userId: knownUserId(post.userId, users),
  };
}

function toLibraryReviewWinner(
  reviewWinner: Pick<DbReviewWinner, "reviewYear" | "category" | "reviewRanking" | "curatedOrder">,
  art: DbReviewWinnerArt | null,
  coordinates: DbSplashArtCoordinate | null,
): LibraryReviewWinner {
  return {
    reviewYear: reviewWinner.reviewYear,
    category: reviewWinner.category,
    reviewRanking: reviewWinner.reviewRanking,
    curatedOrder: reviewWinner.curatedOrder,
    splashArtImageUrl: art?.splashArtImageUrl ?? null,
    coordinates: coordinates
      ? {
        leftXPct: coordinates.leftXPct,
        leftYPct: coordinates.leftYPct,
        leftWidthPct: coordinates.leftWidthPct,
        leftFlipped: coordinates.leftFlipped,
      }
      : null,
  };
}

async function getReviewWinners(context: ResolverContext): Promise<Record<string, LibraryReviewWinner>> {
  const reviewWinners = await context.ReviewWinners.find(
    {},
    { sort: { reviewYear: 1, reviewRanking: 1 } },
    { postId: 1, reviewYear: 1, category: 1, reviewRanking: 1, curatedOrder: 1 },
  ).fetch();
  if (!reviewWinners.length) {
    return {};
  }
  const arts = await context.repos.reviewWinnerArts.getActiveReviewWinnerArt(
    reviewWinners.map((reviewWinner) => reviewWinner.postId),
  );
  const entries = await Promise.all(reviewWinners.map(async (reviewWinner, index) => {
    const art = arts[index];
    const coordinates = art ? await getReviewWinnerArtCoordinates(art._id, context) : null;
    return [reviewWinner.postId, toLibraryReviewWinner(reviewWinner, art, coordinates)] as const;
  }));
  return Object.fromEntries(entries);
}

function toLibrarySequence(
  { sequence, kind }: SequenceWithKind,
  chapters: LibraryChapterRow[],
  posts: Record<string, LibraryPost>,
  users: Record<string, LibraryAuthor>,
): LibrarySequence {
  return {
    _id: sequence._id,
    title: sequence.title,
    kind,
    canonicalCollectionSlug: sequence.canonicalCollectionSlug || null,
    userId: knownUserId(sequence.userId, users),
    description: getSequenceDescription(sequence),
    gridImageId: sequence.gridImageId,
    bannerImageId: sequence.bannerImageId,
    chapters: chapters.map((chapter) => ({
      title: chapter.title || null,
      postIds: chapter.postIds.filter((postId) => posts[postId]),
    })),
  };
}

function withOnlyListedSequences(collections: LibraryCollection[], listedSequenceIds: Set<string>): LibraryCollection[] {
  return collections.map((collection) => ({
    ...collection,
    books: collection.books.map((book) => ({
      ...book,
      sequenceIds: book.sequenceIds.filter((sequenceId) => listedSequenceIds.has(sequenceId)),
    })),
  }));
}

async function buildLibraryData(): Promise<LibraryData> {
  const context = createAnonymousContext({ forumType: "LessWrong" });
  const [curatedSequences, communitySequences, coreCollections, allReviewWinners] = await Promise.all([
    findSequencesInView("curatedSequences", context),
    findSequencesInView("communitySequences", context),
    getCoreCollections(context),
    getReviewWinners(context),
  ]);

  const curatedOrCommunityIds = new Set([...curatedSequences, ...communitySequences].map((sequence) => sequence._id));
  const bookSequences = await findVisibleSequencesByIds(
    coreCollections.bookSequenceIds.filter((sequenceId) => !curatedOrCommunityIds.has(sequenceId)),
    context,
  );
  const bookSequencesById = keyBy(bookSequences, (sequence) => sequence._id);
  const orderedBookSequences = coreCollections.bookSequenceIds.flatMap((sequenceId) => bookSequencesById[sequenceId] ?? []);
  const sequencesWithKinds: SequenceWithKind[] = [
    ...curatedSequences.map((sequence) => ({ sequence, kind: "curated" as const })),
    ...communitySequences.map((sequence) => ({ sequence, kind: "community" as const })),
    ...orderedBookSequences.map((sequence) => ({ sequence, kind: "book" as const })),
  ];
  const sequenceIds = sequencesWithKinds.map(({ sequence }) => sequence._id);

  const chapters = await context.Chapters.find(
    { sequenceId: { $in: sequenceIds } },
    { sort: { number: 1, createdAt: 1 } },
    { sequenceId: 1, title: 1, postIds: 1 },
  ).fetch();
  const postIds = uniq([...chapters.flatMap((chapter) => chapter.postIds), ...Object.keys(allReviewWinners)]);
  const postRows = await context.repos.posts.getLibraryPostsByIds(postIds, MAX_TAGS_PER_POST);
  const { users, tags } = await getAuthorsAndTags(
    postRows,
    sequencesWithKinds.map(({ sequence }) => sequence.userId),
    context,
  );
  const posts = Object.fromEntries(postRows.map((post) => [post._id, toLibraryPost(post, users)]));

  const chaptersBySequenceId = groupBy(chapters, (chapter) => chapter.sequenceId);
  const sequences = sequencesWithKinds.map((sequenceWithKind) => toLibrarySequence(
    sequenceWithKind,
    chaptersBySequenceId[sequenceWithKind.sequence._id] ?? [],
    posts,
    users,
  ));
  const collections = withOnlyListedSequences(coreCollections.collections, new Set(sequenceIds));
  const reviewWinners = Object.fromEntries(
    Object.entries(allReviewWinners).filter(([postId]) => posts[postId]),
  );

  return { users, tags, posts, sequences, collections, reviewWinners };
}

async function buildLibraryAllPosts(): Promise<LibraryAllPosts> {
  const context = createAnonymousContext({ forumType: "LessWrong" });
  const postRows = await context.repos.posts.getLibraryKarmaOrCuratedPosts(LIBRARY_MIN_KARMA, MAX_TAGS_PER_POST);
  const { users, tags } = await getAuthorsAndTags(postRows, [], context);
  return { users, tags, posts: postRows.map((post) => toLibraryPost(post, users)) };
}

const libraryDataCache = new SwrCache<LibraryData, []>({
  generate: buildLibraryData,
  expiryMs: CACHE_EXPIRY_MS,
});

const libraryAllPostsCache = new SwrCache<LibraryAllPosts, []>({
  generate: buildLibraryAllPosts,
  expiryMs: CACHE_EXPIRY_MS,
});

export function getLibraryData(): Promise<LibraryData> {
  return libraryDataCache.get();
}

export function getLibraryAllPosts(): Promise<LibraryAllPosts> {
  return libraryAllPostsCache.get();
}
