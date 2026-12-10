// The Library page's data, as /api/library and /api/library/posts send it: everything the
// page shows, flat and keyed by id, so the client can build its own groupings from it.

export interface LibraryAuthor {
  displayName: string
  slug: string
}

export interface LibraryTag {
  name: string
  core: boolean
}

export interface LibraryPost {
  _id: string
  slug: string
  title: string
  baseScore: number
  readTimeMinutes: number
  postedAt: string | null
  curatedDate: string | null
  userId: string | null
  /** The post's most relevant tags (at most five), most relevant first. */
  tagIds: string[]
}

export interface LibraryChapter {
  title: string | null
  postIds: string[]
}

export interface LibrarySequence {
  _id: string
  title: string
  kind: "curated" | "community" | "book"
  canonicalCollectionSlug: string | null
  userId: string | null
  /** The plaintext description, cut to a few sentences. */
  description: string
  gridImageId: string | null
  bannerImageId: string | null
  chapters: LibraryChapter[]
}

export interface LibraryBook {
  title: string
  sequenceIds: string[]
}

export interface LibraryCollection {
  slug: string
  title: string
  books: LibraryBook[]
}

export interface LibrarySplashArtCoordinates {
  leftXPct: number
  leftYPct: number
  leftWidthPct: number
  leftFlipped: boolean
}

export interface LibraryReviewWinner {
  reviewYear: number
  category: string
  reviewRanking: number
  curatedOrder: number | null
  splashArtImageUrl: string | null
  coordinates: LibrarySplashArtCoordinates | null
}

export interface LibraryData {
  users: Record<string, LibraryAuthor>
  tags: Record<string, LibraryTag>
  /** Every post a sequence, collection or review winner refers to. */
  posts: Record<string, LibraryPost>
  /** Curated and community sequences, and the sequences that are books of a core collection. */
  sequences: LibrarySequence[]
  /** The core collections the page shows as works: rationality, hpmor, codex. */
  collections: LibraryCollection[]
  /** By post id. */
  reviewWinners: Record<string, LibraryReviewWinner>
}

/** "Everything": every post with at least LIBRARY_MIN_KARMA karma, and every curated post. */
export interface LibraryAllPosts {
  users: Record<string, LibraryAuthor>
  tags: Record<string, LibraryTag>
  posts: LibraryPost[]
}

export const LIBRARY_MIN_KARMA = 25;

/** A card as /api/library/view sends it: a post in full; a sequence or collection by id (the page has those). */
export type LibraryViewItem =
  | { kind: "sequence" | "collection", id: string }
  | {
    kind: "post"
    id: string
    postId: string
    title: string
    url: string
    author: LibraryAuthor | null
    minutes: number
    karma: number
    score: number
    date: string | null
    year: number | null
    topic: string
    winner: { year: number, category: string, ranking: number, order: number | null, art: string | null } | null
    curatedAt: string | null
    img: string | null
    sources: string[]
  };

export interface LibraryViewGroup {
  id: string
  title: string
  hue: string | null
  art: string | null
  topic: string | null
  groupYear: number | string | null
  /** How many items the group holds, and the sum of their areas. */
  total: number
  areaTotal: number
  /** The group's first items, in the view's order. */
  items: LibraryViewItem[]
}
