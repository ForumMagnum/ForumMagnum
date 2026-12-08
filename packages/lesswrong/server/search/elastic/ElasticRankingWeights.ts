import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import type { PersonConfidence } from "./ElasticPersonSearch";

type PerCollection = Record<SearchIndexCollectionName, number>;

export const rankingWeights = {
  match: {
    bm25: 3.0,
    allTerms: 1.0,
    titleAll: 1.0,
    phrase: 1.0,
    topicalMax: 5.0,
    pivots: {Posts: 8.1, Comments: 7.6, Users: 12.9, Tags: 5.9, Sequences: 3.8} satisfies PerCollection,
  },
  navigation: {
    identifier: 8.0,
    exactTitle: [0.0, 2.5, 4.5],
    // A wiki/tag page named by a one-word query is the concept's canonical entry
    // point, unlike a post that happens to have a generic one-word title.
    conceptName: 3.0,
    conceptLead: 1.5,
    conceptWord: 1.0,
  },
  relationship: {
    // An exact handle must outrank posts that merely mention it in their title.
    profile: {exact: 8.0, strong: 6.0, weak: 4.0, prefix: 3.0} satisfies Record<PersonConfidence, number>,
    authored: {exact: 3.0, strong: 3.0, weak: 2.0, prefix: 1.0} satisfies Record<PersonConfidence, number>,
    authoredComment: {exact: 2.0, strong: 2.0, weak: 1.5, prefix: 0.5} satisfies Record<PersonConfidence, number>,
    minorShare: 0.5,
    // Profiles below this get the minor share: inactive namesakes, not active members.
    minorProfileKarma: 100,
  },
  popularity: {
    slope: 0.8,
    userSlope: 2.0,
    userCap: 10.0,
    cap: 4.0,
    gateFloor: 0.1,
    // A one-word query in, or starting a word of, the title opens the popularity
    // gate to at least this much, so popular titled posts beat passing body
    // mentions. It adds nothing for an unpopular title, so generic exact titles
    // still have no unconditional priority.
    titleGate: 1.0,
    pivots: {Posts: 15, Comments: 4, Tags: 5, Sequences: 15, Users: 3000} satisfies PerCollection,
  },
  context: {
    typeOffsets: {Posts: 0.0, Comments: 0.0, Tags: 0.0, Sequences: 0.0, Users: -0.5} satisfies PerCollection,
    curated: 0.5,
    event: 1.0,
    // Elasticsearch rejects negative function scores. Every document receives this
    // constant so the offsets above never push a script result below zero.
    baseline: 2.0,
  },
};
