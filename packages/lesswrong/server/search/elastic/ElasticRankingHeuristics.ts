import type {
  QueryDslFunctionScoreContainer,
  QueryDslQueryContainer,
} from "@elastic/elasticsearch/lib/api/types";
import groupBy from "lodash/groupBy";
import type { SearchFilterParams } from "@/lib/search/searchFilters";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import { IndexConfig } from "./ElasticConfig";
import { compileAuthorshipQuery } from "./ElasticQuery";
import type { PersonSearch } from "./ElasticPersonSearch";
import type { SearchIdentifier } from "./ElasticSearchReading";
import { rankingWeights } from "./ElasticRankingWeights";

function navigationPoints(tokenCount: number): number {
  const steps = rankingWeights.navigation.exactTitle;
  if (tokenCount < 1) return 0;
  return steps[Math.min(tokenCount, steps.length) - 1];
}

export function identifierQuery(collectionName: SearchIndexCollectionName, identifier: SearchIdentifier): QueryDslQueryContainer | undefined {
  if (collectionName === "Comments" && identifier.commentId) return {term: {objectID: {value: identifier.commentId}}};
  if (identifier.collectionName !== collectionName) return undefined;
  if (identifier.objectID) return {term: {objectID: {value: identifier.objectID}}};
  if (!identifier.slug) return undefined;
  if (collectionName === "Users") return {term: {"slug.sort": {value: identifier.slug, case_insensitive: true}}};
  if (collectionName === "Posts" || collectionName === "Tags") return {term: {slug: {value: identifier.slug}}};
  return undefined;
}

export function identityFunctions(identity: QueryDslQueryContainer | undefined, pastedId: string | undefined): QueryDslFunctionScoreContainer[] {
  const {identifier} = rankingWeights.navigation;
  return [
    ...(identity ? [{weight: identifier, filter: identity}] : []),
    ...(pastedId ? [{weight: identifier, filter: {term: {objectID: {value: pastedId}}}}] : []),
  ];
}

const matchScript = "params.bm25 * _score * _score / (_score * _score + params.k * params.k)";

/** Popularity grows with the log of karma, and the gate opens it with the square of the text match */
const popularityGate = `
  double karma = doc.containsKey(params.karmaField) && doc[params.karmaField].size() > 0
    ? Math.max(0, doc[params.karmaField].value) : 0;
  double popularity = Math.min((double) params.cap, (double) params.slope * Math.log(1 + karma / (double) params.pivot) / Math.log(2));
  double normalizedMatch = Math.min(_score, (double) params.matchMax) / (double) params.matchMax;
  double gate = (double) params.gateFloor + (1 - (double) params.gateFloor) * normalizedMatch * normalizedMatch;
`;

const popularityScript = `${popularityGate}
  double context = (double) params.baseline + (double) params.typeOffset;
  double eventWeight = (double) params.eventWeight;
  if (eventWeight > 0 && doc.containsKey('startTime') && doc['startTime'].size() > 0
      && doc.containsKey('isEvent') && doc['isEvent'].size() > 0 && doc['isEvent'].value) {
    double distance = doc['startTime'].value.toInstant().toEpochMilli() - (double) params.now;
    double beyondOffset = Math.max(0, distance - (double) params.eventOffsetMs);
    double scale = (double) params.eventScaleMs;
    double decay = Math.exp(-beyondOffset * beyondOffset * Math.log(2) / (scale * scale));
    if (distance >= 0) context += eventWeight * decay;
  }
  return popularity * gate + context;
`;

const titleGateScript = `${popularityGate}
  return popularity * Math.max(0, (double) params.titleGate - gate);
`;

const dayMs = 24 * 60 * 60 * 1000;

export function textFields({title, body}: IndexConfig): string[] {
  return [title, body].filter((field): field is string => !!field);
}

function residualTopicQuery(config: IndexConfig, topic: string): QueryDslQueryContainer {
  return {multi_match: {
    query: topic,
    fields: config.fields.map(field => field.split("^")[0]).filter(name => !name.startsWith("author")),
    minimum_should_match: "2<75%",
  }};
}

export interface RelationshipBranch {
  query: QueryDslQueryContainer;
  weight: number;
}

/** One set of branches per confidence, so the query's size doesn't grow with the number of candidates */
export function relationshipBranches(collectionName: SearchIndexCollectionName, config: IndexConfig, {topic, candidates}: PersonSearch): RelationshipBranch[] {
  const {profile, authored, authoredComment, minorShare, minorProfileKarma} = rankingWeights.relationship;
  return Object.values(groupBy(candidates, candidate => candidate.confidence)).flatMap(group => {
    const userIds = group.map(candidate => candidate.userId);
    const {confidence} = group[0];
    const branches: RelationshipBranch[] = [];
    if (collectionName === "Users" && !topic) {
      const profileIds: QueryDslQueryContainer = {terms: {objectID: userIds}};
      branches.push({query: {bool: {should: [], filter: [profileIds, {range: {karma: {gte: minorProfileKarma}}}]}}, weight: profile[confidence]});
      branches.push({query: {bool: {should: [], filter: [profileIds, {range: {karma: {lt: minorProfileKarma}}}]}}, weight: profile[confidence] * minorShare});
    }
    const author = compileAuthorshipQuery(collectionName, userIds);
    if (author) {
      const query: QueryDslQueryContainer = topic
        ? {bool: {should: [], filter: [author], must: [residualTopicQuery(config, topic)]}}
        : author;
      branches.push({query, weight: (collectionName === "Comments" ? authoredComment : authored)[confidence]});
    }
    return branches;
  });
}

export function relationshipScore(relationships: RelationshipBranch[]): QueryDslQueryContainer {
  return {function_score: {
    query: {match_all: {}}, functions: [{weight: 0}, ...relationships.map(branch => ({weight: branch.weight, filter: branch.query}))],
    score_mode: "max", boost_mode: "replace",
  }};
}

function hasPhraseWords(search: string): boolean {
  return (search.match(/[\p{L}\p{N}]+/gu)?.length ?? 0) >= 2;
}

// Shorter fragments ("udt", "cev") continue too many unrelated titles.
const minTitlePrefixLength = 4;
const minConceptLength = 3;

/**
 * Titles continuing the query: a phrase prefix for several words, or a title
 * word starting with a single unfinished word ("trans" for "Transgender").
 */
export function titlePrefixQuery(title: string | undefined, search: string): QueryDslQueryContainer | undefined {
  if (!title) return undefined;
  if (hasPhraseWords(search)) return {match_phrase_prefix: {[`${title}.exact`]: {query: search, max_expansions: 50}}};
  const word = search.trim().toLowerCase();
  if (word.length < minTitlePrefixLength || !/^[\p{L}\p{N}]+$/u.test(word)) return undefined;
  return {prefix: {[`${title}.exact`]: {value: word}}};
}

/**
 * For one-word queries on wiki/tag pages: the exact name, or a name whose first
 * word is the query or a near spelling of it ("career" for "Careers").
 */
function conceptNameFunctions(collectionName: SearchIndexCollectionName, search: string, tokenCount: number): QueryDslFunctionScoreContainer[] {
  const word = search.trim().toLowerCase();
  if (collectionName !== "Tags" || tokenCount !== 1 || word.length < minConceptLength || !/^[\p{L}\p{N}]+$/u.test(word)) return [];
  const {conceptName, conceptLead, conceptWord} = rankingWeights.navigation;
  const exactName: QueryDslQueryContainer = {term: {"name.sort": {value: search.trim(), case_insensitive: true}}};
  const leadWord: QueryDslQueryContainer = {span_first: {match: {span_multi: {match: {fuzzy: {"name.exact": {value: word, fuzziness: "AUTO", prefix_length: 1}}}}}, end: 1}};
  return [
    {weight: conceptName, filter: exactName},
    {weight: conceptLead, filter: {bool: {should: [], must_not: [exactName], filter: [leadWord]}}},
    {weight: conceptWord, filter: {bool: {should: [], must_not: [exactName, leadWord], filter: [{match: {name: {query: word}}}]}}},
  ];
}

function phraseQuery({title, body}: IndexConfig, search: string): QueryDslQueryContainer {
  const phrases: QueryDslQueryContainer[] = [];
  if (title) phrases.push({match_phrase: {[`${title}.exact`]: {query: search, slop: 1}}});
  if (body) phrases.push({match_phrase: {[`${body}.exact`]: {query: search, slop: 2}}});
  return {bool: {should: phrases, minimum_should_match: 1}};
}

export function compoundTitleQuery(title: string | undefined, search: string): QueryDslQueryContainer | undefined {
  const token = search.trim().toLowerCase();
  if (!title || !/^[a-z]{12,24}$/.test(token)) return undefined;
  const alternatives: QueryDslQueryContainer[] = [];
  for (let split = 3; split <= token.length - 3; split++) {
    alternatives.push({span_near: {
      clauses: [token.slice(0, split), token.slice(split)].map(part => ({span_multi: {match: {
        fuzzy: {[`${title}.exact`]: {value: part, fuzziness: 1, prefix_length: 2, max_expansions: 5}},
      }}})),
      slop: 0, in_order: true,
    }});
  }
  return {dis_max: {queries: alternatives, tie_breaker: 0}};
}

export function matchFunctions(collectionName: SearchIndexCollectionName, config: IndexConfig, search: string, tokenCount: number, scoreProximity: boolean): QueryDslFunctionScoreContainer[] {
  const {bm25, allTerms, phrase, pivots} = rankingWeights.match;
  const fields = textFields(config);
  const functions: QueryDslFunctionScoreContainer[] = [
    {script_score: {script: {source: matchScript, params: {bm25, k: pivots[collectionName]}}}},
  ];
  if (tokenCount && fields.length) {
    const coverage: QueryDslQueryContainer = {multi_match: {
      query: search, fields, type: "cross_fields", operator: "and",
    }};
    const compound = scoreProximity ? compoundTitleQuery(config.title, search) : undefined;
    functions.push({weight: allTerms, filter: compound
      ? {dis_max: {queries: [coverage, compound], tie_breaker: 0}} : coverage});
  }
  if (scoreProximity && hasPhraseWords(search)) {
    functions.push({weight: phrase, filter: phraseQuery(config, search)});
  }
  return functions;
}

export function titleFunctions(collectionName: SearchIndexCollectionName, config: IndexConfig, search: string, tokenCount: number): QueryDslFunctionScoreContainer[] {
  const {title} = config;
  if (!title) return [];
  const functions: QueryDslFunctionScoreContainer[] = [];
  const titlePrefix = titlePrefixQuery(title, search);
  const titleCoverage: QueryDslQueryContainer = {match: {[title]: {query: search, operator: "and"}}};
  functions.push({weight: rankingWeights.match.titleAll * (tokenCount === 1 ? 0.5 : 1), filter: titlePrefix
    ? {bool: {should: [titleCoverage, titlePrefix], minimum_should_match: 1}}
    : titleCoverage});
  const navigationMatches: QueryDslQueryContainer[] = [{
    term: {[`${title}.sort`]: {value: search.trim(), case_insensitive: true}},
  }];
  if (titlePrefix) {
    navigationMatches.push({bool: {should: [], filter: [titlePrefix], must_not: [
      {match_phrase: {[`${title}.exact`]: {query: search, slop: 1}}},
    ]}});
    functions.push({weight: rankingWeights.match.phrase, filter: {bool: {
      should: [], filter: [titlePrefix], must_not: [phraseQuery(config, search)],
    }}});
  }
  functions.push({weight: navigationPoints(tokenCount), filter: {bool: {should: navigationMatches, minimum_should_match: 1}}});
  functions.push(...conceptNameFunctions(collectionName, search, tokenCount));
  return functions;
}

export function curatedFunctions(collectionName: SearchIndexCollectionName): QueryDslFunctionScoreContainer[] {
  return collectionName === "Posts" || collectionName === "Sequences"
    ? [{weight: rankingWeights.context.curated, filter: {term: {curated: true}}}]
    : [];
}

export function wantsUpcomingEvents(search: string, {events, publishedAfter, publishedBefore}: SearchFilterParams): boolean {
  if (/\b(?:19|20)\d{2}\b/.test(search) || publishedAfter !== undefined || publishedBefore !== undefined) return false;
  return /\b(?:meetups?|meetings?|events?|upcoming)\b/i.test(search) || events === "only";
}

export function popularityFunctions({collectionName, config, search, titleWord, person, eventIntent}: {
  collectionName: SearchIndexCollectionName,
  config: IndexConfig,
  search: string,
  titleWord: boolean,
  person?: PersonSearch,
  eventIntent: boolean,
}): QueryDslFunctionScoreContainer[] {
  const {context, popularity} = rankingWeights;
  const {title} = config;
  const isUsers = collectionName === "Users";
  const resolvedProfile: QueryDslQueryContainer | undefined = isUsers && person && !person.topic
    ? {terms: {objectID: person.candidates.map(candidate => candidate.userId)}} : undefined;
  const params = {
    karmaField: config.karmaField ?? "baseScore", pivot: popularity.pivots[collectionName], cap: isUsers ? popularity.userCap : popularity.cap, slope: isUsers ? popularity.userSlope : popularity.slope,
    gateFloor: popularity.gateFloor, matchMax: rankingWeights.match.topicalMax,
    baseline: context.baseline, typeOffset: context.typeOffsets[collectionName],
    eventWeight: collectionName === "Posts" && eventIntent ? context.event : 0,
    eventScaleMs: 30 * dayMs, eventOffsetMs: 7 * dayMs, now: Date.now(),
  };
  const functions: QueryDslFunctionScoreContainer[] = [{
    ...(resolvedProfile ? {filter: {bool: {should: [], must_not: [resolvedProfile]}}} : {}),
    script_score: {script: {source: popularityScript, params}},
  }];
  const titlePrefix = titleWord ? titlePrefixQuery(title, search) : undefined;
  if (titlePrefix && title) functions.push({
    filter: {bool: {should: [{match: {[title]: {query: search}}}, titlePrefix], minimum_should_match: 1}},
    script_score: {script: {source: titleGateScript, params: {...params, titleGate: popularity.titleGate}}},
  });
  if (resolvedProfile) functions.push({filter: resolvedProfile, script_score: {script: {
    source: popularityScript, params: {...params, gateFloor: 1, typeOffset: 0},
  }}});
  return functions;
}
