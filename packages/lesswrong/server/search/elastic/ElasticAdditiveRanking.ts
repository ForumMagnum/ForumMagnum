import type {
  FieldValue,
  QueryDslFunctionScoreContainer as ScoreFunction,
  QueryDslQueryContainer as Query,
  SearchHighlightField,
  SearchRequest,
  SortCombinations,
} from "@elastic/elasticsearch/lib/api/types";
import type { SearchFilterParams, SearchPostType, SearchSort } from "@/lib/search/searchFilters";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import ElasticQuery, { type Fuzziness, type SearchAudience } from "./ElasticQuery";
import { IndexConfig, collectionNameToConfig } from "./ElasticConfig";
import { contentTokens } from "./parseQuery";
import type { PersonConfidence, PersonSearch } from "./ElasticPersonSearch";
import { SearchIdentifier, SearchReading, matchText } from "./ElasticSearchReading";

type PerCollection = Record<SearchIndexCollectionName, number>;
type PerConfidence = Record<PersonConfidence, number>;

const weights = {
  bm25: 3.0,
  matchPivots: {Posts: 8.1, Comments: 7.6, Users: 12.9, Tags: 5.9, Sequences: 3.8} satisfies PerCollection,
  allTerms: 1.0,
  titleAll: 1.0,
  phrase: 1.0,
  topicalMax: 5.0,
  identifier: 8.0,
  exactTitle: [0.0, 2.5, 4.5],
  concept: {name: 3.0, lead: 1.5, word: 1.0},
  profile: {exact: 8.0, strong: 6.0, weak: 4.0, prefix: 3.0} satisfies PerConfidence,
  authored: {exact: 3.0, strong: 3.0, weak: 2.0, prefix: 1.0} satisfies PerConfidence,
  authoredComment: {exact: 2.0, strong: 2.0, weak: 1.5, prefix: 0.5} satisfies PerConfidence,
  minorProfileShare: 0.5,
  minorProfileKarma: 100,
  popularity: {slope: 0.8, cap: 4.0, userSlope: 2.0, userCap: 10.0, gateFloor: 0.1, titleGate: 1.0},
  popularityPivots: {Posts: 15, Comments: 4, Tags: 5, Sequences: 15, Users: 3000} satisfies PerCollection,
  usersOffset: -0.5,
  curated: 0.5,
  event: 1.0,
  baseline: 2.0,
};

const dayMs = 24 * 60 * 60 * 1000;

const matchScript = "params.bm25 * _score * _score / (_score * _score + params.k * params.k)";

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
    if (distance >= 0) context += eventWeight * Math.exp(-beyondOffset * beyondOffset * Math.log(2) / (scale * scale));
  }
  return popularity * gate + context;
`;

const titleGateScript = `${popularityGate}
  return popularity * Math.max(0, (double) params.titleGate - gate);
`;

const newestFirst: SortCombinations = {publicDateMs: {order: "desc", missing: "_last", unmapped_type: "long"}};
const tiebreaks: SortCombinations[] = [{objectID: "asc"}, {_index: "asc"}];
const searchSorts: Record<SearchSort, SortCombinations[]> = {
  relevance: [{_score: {order: "desc"}}, newestFirst, ...tiebreaks],
  karma: [
    {baseScore: {order: "desc", missing: "_last", unmapped_type: "double"}},
    {karma: {order: "desc", missing: "_last", unmapped_type: "double"}},
    newestFirst,
    ...tiebreaks,
  ],
  newest: [newestFirst, ...tiebreaks],
  oldest: [{publicDateMs: {order: "asc", missing: "_last", unmapped_type: "long"}}, ...tiebreaks],
};

const tagFilterFields: Partial<Record<SearchIndexCollectionName, string>> = {Posts: "tags._id", Users: "tags._id", Comments: "tags", Tags: "objectID"};
const creditedAuthorFields: Partial<Record<SearchIndexCollectionName, string>> = {Posts: "coauthorIds", Sequences: "collectedAuthorIds"};

const anyOf = (should: Query[]): Query => ({bool: {should, minimum_should_match: 1}});
const butNot = (query: Query, ...mustNot: Query[]): Query => ({bool: {should: [], filter: [query], must_not: mustNot}});
const objectId = (value: string): Query => ({term: {objectID: {value}}});
const fieldNames = ({fields}: IndexConfig) => fields.map(field => field.split("^")[0]);
const textFields = ({title, body}: IndexConfig) => [title, body].filter((field): field is string => !!field);
const singleWord = (search: string) => {
  const word = search.trim().toLowerCase();
  return /^[\p{L}\p{N}]+$/u.test(word) ? word : undefined;
};
const hasPhraseWords = (search: string) => (search.match(/[\p{L}\p{N}]+/gu)?.length ?? 0) >= 2;
const minimumShouldMatch = (search: string) => contentTokens(search).length >= 5 ? "60%" : "2<75%";
const fuzzy = {fuzziness: 1, prefix_length: 2, max_expansions: 10};
const orCompound = (query: Query, compound?: Query): Query => compound ? {dis_max: {queries: [query, compound]}} : query;

const searchIndexName = (collectionName: SearchIndexCollectionName) => collectionName.toLowerCase();

function compileAuthorshipQuery(collectionName: SearchIndexCollectionName, ids: string[]): Query | undefined {
  if (collectionName === "Comments") return {terms: {userId: ids}};
  const credited = creditedAuthorFields[collectionName];
  return credited ? anyOf([{terms: {userId: ids}}, {terms: {[credited]: ids}}]) : undefined;
}

function postTypeFilter(types: SearchPostType[]): Query {
  const typed: Record<Exclude<SearchPostType, "article">, Query> = {
    question: {term: {question: true}},
    linkpost: butNot({exists: {field: "url"}}, {term: {url: ""}}),
  };
  const article = {bool: {should: [], must_not: Object.values(typed)}};
  return anyOf([...types.map(type => type === "article" ? article : typed[type]), {term: {isEvent: true}}]);
}

function postFilter(collectionName: SearchIndexCollectionName, postId: string): Query {
  switch (collectionName) {
    case "Comments": return {term: {postId}};
    case "Posts": return objectId(postId);
    default: return {match_none: {}};
  }
}

function tagClauses(collectionName: SearchIndexCollectionName, {tagIds, tagMatch}: SearchFilterParams): Query[] {
  if (!tagIds?.length) return [];
  const field = tagFilterFields[collectionName];
  if (!field) return [{match_none: {}}];
  return tagMatch === "all" ? tagIds.map(id => ({term: {[field]: id}})) : [{terms: {[field]: tagIds}}];
}

function authorClause(collectionName: SearchIndexCollectionName, authorIds: string[]): Query {
  if (collectionName === "Users") return {terms: {objectID: authorIds}};
  return compileAuthorshipQuery(collectionName, authorIds) ?? {match_none: {}};
}

function eventClauses(events: SearchFilterParams["events"]): Query[] {
  const isEvent: Query = {term: {isEvent: true}};
  if (events === "only") return [isEvent];
  if (events === "exclude") return [{bool: {should: [], must_not: [isEvent]}}];
  return [];
}

function filterClauses(collectionName: SearchIndexCollectionName, config: IndexConfig, filters: SearchFilterParams): Query[] {
  const {authorIds, postTypes, events, publishedAfter, publishedBefore, af, minKarma, postId} = filters;
  const published = publishedAfter !== undefined || publishedBefore !== undefined;
  return [
    ...tagClauses(collectionName, filters),
    ...(authorIds?.length ? [authorClause(collectionName, authorIds)] : []),
    ...(postTypes?.length && collectionName === "Posts" ? [postTypeFilter(postTypes)] : []),
    ...eventClauses(events),
    ...(published ? [{range: {publicDateMs: {gte: publishedAfter, lte: publishedBefore}}}] : []),
    ...(af && collectionName !== "Tags" ? [{term: {af: true}}] : []),
    ...(minKarma !== undefined ? [{range: {[config.karmaField ?? "baseScore"]: {gte: minKarma}}}] : []),
    ...(postId !== undefined ? [postFilter(collectionName, postId)] : []),
  ];
}

function identifierQuery(collectionName: SearchIndexCollectionName, identifier: SearchIdentifier): Query | undefined {
  if (collectionName === "Comments" && identifier.commentId) return objectId(identifier.commentId);
  if (identifier.collectionName !== collectionName) return undefined;
  if (identifier.objectID) return objectId(identifier.objectID);
  if (!identifier.slug) return undefined;
  return collectionName === "Users"
    ? {term: {"slug.sort": {value: identifier.slug, case_insensitive: true}}}
    : {term: {slug: {value: identifier.slug}}};
}

function titlePrefixQuery(title: string | undefined, search: string): Query | undefined {
  if (!title) return undefined;
  if (hasPhraseWords(search)) return {match_phrase_prefix: {[`${title}.exact`]: {query: search, max_expansions: 50}}};
  const word = singleWord(search);
  return word && word.length >= 4 ? {prefix: {[`${title}.exact`]: {value: word}}} : undefined;
}

function compoundTitleQuery(title: string | undefined, search: string): Query | undefined {
  const token = search.trim().toLowerCase();
  if (!title || !/^[a-z]{12,24}$/.test(token)) return undefined;
  const splits = Array.from({length: token.length - 5}, (_, index) => index + 3);
  return {dis_max: {queries: splits.map(split => ({span_near: {
    clauses: [token.slice(0, split), token.slice(split)].map(part => ({span_multi: {match: {
      fuzzy: {[`${title}.exact`]: {value: part, fuzziness: 1, prefix_length: 2, max_expansions: 5}},
    }}})),
    slop: 0, in_order: true,
  }}))}};
}

function phraseQuery({title, body}: IndexConfig, search: string): Query {
  return anyOf([
    ...(title ? [{match_phrase: {[`${title}.exact`]: {query: search, slop: 1}}}] : []),
    ...(body ? [{match_phrase: {[`${body}.exact`]: {query: search, slop: 2}}}] : []),
  ]);
}

function userNameRecall(search: string, minimumShouldMatch: string, fuzziness: Fuzziness): Query {
  return anyOf([
    objectId(search),
    {match: {"displayName.exact": {query: search, fuzziness, prefix_length: 1, minimum_should_match: minimumShouldMatch}}},
    {match_phrase_prefix: {"displayName.exact": {query: search}}},
  ]);
}

function compileRecall(collectionName: SearchIndexCollectionName, config: IndexConfig, search: string, exact: boolean): Query {
  if (!search) return {match_all: {}};
  const names = fieldNames(config);
  const msm = minimumShouldMatch(search);
  const wordFuzziness = exact ? {} : fuzzy;
  const titleFuzziness = exact ? {} : {fuzziness: "AUTO", prefix_length: 1, max_expansions: 10};
  if (collectionName === "Users") return anyOf([
    userNameRecall(search, msm, exact ? 0 : "AUTO"),
    {multi_match: {query: search, fields: names.filter(name => name !== "displayName"), minimum_should_match: msm}},
  ]);
  return anyOf([
    objectId(search),
    {multi_match: {query: search, fields: names, type: "best_fields", ...wordFuzziness, minimum_should_match: msm}},
    {multi_match: {query: search, fields: names.map(name => `${name}.exact`), type: "phrase", slop: 2}},
    {match_phrase_prefix: {[`${names[0]}.exact`]: {query: search}}},
    ...(config.title ? [{match: {[config.title]: {query: search, ...titleFuzziness, minimum_should_match: msm}}}] : []),
  ]);
}

function matchFunctions(collectionName: SearchIndexCollectionName, config: IndexConfig, search: string, tokenCount: number, isText: boolean): ScoreFunction[] {
  const fields = textFields(config);
  const compound = isText ? compoundTitleQuery(config.title, search) : undefined;
  return [
    {script_score: {script: {source: matchScript, params: {bm25: weights.bm25, k: weights.matchPivots[collectionName]}}}},
    ...(tokenCount && fields.length ? [{weight: weights.allTerms, filter: orCompound(
      {multi_match: {query: search, fields, type: "cross_fields", operator: "and"}}, compound,
    )}] : []),
    ...(isText && hasPhraseWords(search) ? [{weight: weights.phrase, filter: phraseQuery(config, search)}] : []),
  ];
}

function conceptFunctions(collectionName: SearchIndexCollectionName, search: string, tokenCount: number): ScoreFunction[] {
  const word = singleWord(search);
  if (collectionName !== "Tags" || tokenCount !== 1 || !word || word.length < 3) return [];
  const name: Query = {term: {"name.sort": {value: search.trim(), case_insensitive: true}}};
  const lead: Query = {span_first: {match: {span_multi: {match: {fuzzy: {"name.exact": {value: word, fuzziness: "AUTO", prefix_length: 1}}}}}, end: 1}};
  return [
    {weight: weights.concept.name, filter: name},
    {weight: weights.concept.lead, filter: butNot(lead, name)},
    {weight: weights.concept.word, filter: butNot({match: {name: {query: word}}}, name, lead)},
  ];
}

function titleFunctions(collectionName: SearchIndexCollectionName, config: IndexConfig, search: string, tokenCount: number): ScoreFunction[] {
  const {title} = config;
  if (!title) return [];
  const prefix = titlePrefixQuery(title, search);
  const coverage: Query = {match: {[title]: {query: search, operator: "and"}}};
  const exact: Query = {term: {[`${title}.sort`]: {value: search.trim(), case_insensitive: true}}};
  const unfinished = prefix && butNot(prefix, {match_phrase: {[`${title}.exact`]: {query: search, slop: 1}}});
  return [
    {weight: weights.titleAll * (tokenCount === 1 ? 0.5 : 1), filter: prefix ? anyOf([coverage, prefix]) : coverage},
    ...(prefix ? [{weight: weights.phrase, filter: butNot(prefix, phraseQuery(config, search))}] : []),
    {weight: weights.exactTitle[Math.min(tokenCount, weights.exactTitle.length) - 1], filter: unfinished ? anyOf([exact, unfinished]) : exact},
    ...conceptFunctions(collectionName, search, tokenCount),
  ];
}

function wantsUpcomingEvents(search: string, {events, publishedAfter, publishedBefore}: SearchFilterParams): boolean {
  if (/\b(?:19|20)\d{2}\b/.test(search) || publishedAfter !== undefined || publishedBefore !== undefined) return false;
  return /\b(?:meetups?|meetings?|events?|upcoming)\b/i.test(search) || events === "only";
}

interface PopularityInput {
  collectionName: SearchIndexCollectionName;
  config: IndexConfig;
  search: string;
  titleWord: boolean;
  profiles?: Query;
  eventIntent: boolean;
}

function popularityFunctions({collectionName, config, search, titleWord, profiles, eventIntent}: PopularityInput): ScoreFunction[] {
  const {popularity} = weights;
  const isUsers = collectionName === "Users";
  const params = {
    karmaField: config.karmaField ?? "baseScore", pivot: weights.popularityPivots[collectionName],
    cap: isUsers ? popularity.userCap : popularity.cap, slope: isUsers ? popularity.userSlope : popularity.slope,
    gateFloor: popularity.gateFloor, matchMax: weights.topicalMax, titleGate: popularity.titleGate,
    baseline: weights.baseline, typeOffset: isUsers ? weights.usersOffset : 0,
    eventWeight: collectionName === "Posts" && eventIntent ? weights.event : 0,
    eventScaleMs: 30 * dayMs, eventOffsetMs: 7 * dayMs, now: Date.now(),
  };
  const titlePrefix = titleWord ? titlePrefixQuery(config.title, search) : undefined;
  return [
    {...(profiles && {filter: {bool: {should: [], must_not: [profiles]}}}), script_score: {script: {source: popularityScript, params}}},
    ...(titlePrefix && config.title ? [{
      filter: anyOf([{match: {[config.title]: {query: search}}}, titlePrefix]),
      script_score: {script: {source: titleGateScript, params}},
    }] : []),
    ...(profiles ? [{filter: profiles, script_score: {script: {source: popularityScript, params: {...params, gateFloor: 1, typeOffset: 0}}}}] : []),
  ];
}

interface Relationship {
  query: Query;
  weight: number;
}

function relationships(collectionName: SearchIndexCollectionName, config: IndexConfig, {topic, candidates}: PersonSearch): Relationship[] {
  return (["exact", "strong", "weak", "prefix"] as const).flatMap(confidence => {
    const userIds = candidates.filter(candidate => candidate.confidence === confidence).map(candidate => candidate.userId);
    if (!userIds.length) return [];
    const author = compileAuthorshipQuery(collectionName, userIds);
    const topicQuery: Query = {multi_match: {
      query: topic, fields: fieldNames(config).filter(name => !name.startsWith("author")), minimum_should_match: "2<75%",
    }};
    const profile = weights.profile[confidence];
    return [
      ...(collectionName === "Users" && !topic ? [
        {query: {bool: {should: [], filter: [{terms: {objectID: userIds}}, {range: {karma: {gte: weights.minorProfileKarma}}}]}}, weight: profile},
        {query: {bool: {should: [], filter: [{terms: {objectID: userIds}}, {range: {karma: {lt: weights.minorProfileKarma}}}]}}, weight: profile * weights.minorProfileShare},
      ] : []),
      ...(author ? [{
        query: topic ? {bool: {should: [], filter: [author], must: [topicQuery]}} : author,
        weight: (collectionName === "Comments" ? weights.authoredComment : weights.authored)[confidence],
      }] : []),
    ];
  });
}

function topicalQuery(collectionName: SearchIndexCollectionName, config: IndexConfig, search: string, isText: boolean): Query {
  if (!search) return {match_none: {}};
  if (collectionName === "Users") return userNameRecall(search, "2<75%", "AUTO");
  const ordinary: Query = {multi_match: {query: search, fields: textFields(config), ...fuzzy, minimum_should_match: "2<75%"}};
  return orCompound(ordinary, isText ? compoundTitleQuery(config.title, search) : undefined);
}

interface BranchInput {
  collectionName: SearchIndexCollectionName;
  config: IndexConfig;
  reading: SearchReading;
  person?: PersonSearch;
  recall: Query;
  exact: boolean;
  eventIntent: boolean;
}

function compileInterpretation({collectionName, config, reading, person, recall, eventIntent}: BranchInput, related: Relationship[]): Query {
  const search = matchText(reading);
  const isText = reading.t === "Text";
  const tokenCount = isText ? contentTokens(search).length : 0;
  const identities = [
    reading.t === "Identifier" ? identifierQuery(collectionName, reading.identifier) : undefined,
    isText && reading.pastedId ? objectId(reading.pastedId) : undefined,
  ].flatMap(filter => filter ? [{weight: weights.identifier, filter}] : []);
  const topical = topicalQuery(collectionName, config, search, isText);
  const profiles: Query | undefined = collectionName === "Users" && person && !person.topic
    ? {terms: {objectID: person.candidates.map(candidate => candidate.userId)}} : undefined;
  const inner: Query = {function_score: {
    query: {bool: {should: [], filter: [recall], must: [{dis_max: {queries: [topical, {match_all: {boost: 0}}]}}]}},
    functions: matchFunctions(collectionName, config, search, tokenCount, isText),
    score_mode: "sum", boost_mode: "replace",
  }};
  const outer: Query = {function_score: {
    query: inner,
    functions: [
      ...identities,
      ...(tokenCount ? titleFunctions(collectionName, config, search, tokenCount) : []),
      ...(collectionName === "Posts" || collectionName === "Sequences" ? [{weight: weights.curated, filter: {term: {curated: true}}}] : []),
      ...popularityFunctions({collectionName, config, search, titleWord: tokenCount === 1, profiles, eventIntent}),
    ],
    score_mode: "sum", boost_mode: "sum",
  }};
  return related.length ? {bool: {should: [], must: [outer, {function_score: {
    query: {match_all: {}},
    functions: [{weight: 0}, ...related.map(({query, weight}) => ({weight, filter: query}))],
    score_mode: "max", boost_mode: "replace",
  }}]}} : outer;
}

function branchRecall({collectionName, config, reading, recall, exact}: BranchInput, related: Relationship[]): Query {
  if (reading.t === "Identifier") return identifierQuery(collectionName, reading.identifier) ?? {match_none: {}};
  const compound = exact ? undefined : compoundTitleQuery(config.title, reading.search);
  const titleRecall = reading.t === "Text" ? [compound, titlePrefixQuery(config.title, reading.search)] : [];
  return anyOf([recall, ...titleRecall.flatMap(query => query ? [query] : []), ...related.map(({query}) => query)]);
}

function compileIndexBranch(input: BranchInput, eligibility: Query[]): Query {
  const {collectionName, config, person, reading} = input;
  const related = person ? relationships(collectionName, config, person) : [];
  const interpretations = [compileInterpretation({
    ...input,
    recall: branchRecall(input, related),
  }, person?.topic ? [] : related)];
  if (person?.topic && related.length && reading.t === "Text") {
    interpretations.push(compileInterpretation({
      ...input,
      reading: {...reading, search: person.topic},
      recall: anyOf(related.map(({query}) => query)),
    }, related));
  }
  return {bool: {
    should: [],
    filter: [{term: {_index: searchIndexName(collectionName)}}, ...eligibility],
    must: [{dis_max: {queries: interpretations}}],
  }};
}

export function personSearchApplies(reading: SearchReading, collectionNames: SearchIndexCollectionName[]): boolean {
  return reading.t === "Text" && !!reading.search
    && collectionNames.some(collectionName => collectionName === "Users" || !!compileAuthorshipQuery(collectionName, []));
}

interface SearchQueryData {
  collectionNames: SearchIndexCollectionName[];
  reading: SearchReading;
  audience: SearchAudience;
  sort: SearchSort;
  offset: number;
  limit: number;
  searchAfter?: FieldValue[];
  filters: SearchFilterParams;
  preTag?: string;
  postTag?: string;
  person?: PersonSearch;
}

function fieldHighlights({highlight = []}: IndexConfig, search: string, recall: Query): Record<string, Query> | undefined {
  return search ? Object.fromEntries(highlight.map(name => [name === "displayName" ? `${name}.exact` : name, recall])) : undefined;
}

interface CompiledCollection {
  branch: Query;
  highlightFields: Record<string, SearchHighlightField>;
  excludes: string[];
}

function compileCollection(collectionName: SearchIndexCollectionName, {reading, audience, sort, filters, preTag, postTag, person}: SearchQueryData, eventIntent: boolean): CompiledCollection {
  const {search} = reading;
  const tokens = reading.t === "Advanced" ? reading.tokens : [];
  const config = collectionNameToConfig(collectionName);
  const exact = sort !== "relevance";
  const elasticQuery = new ElasticQuery({index: searchIndexName(collectionName), search, filters: [], preTag, postTag}, exact ? 0 : undefined);
  const advanced = reading.t === "Advanced" ? elasticQuery.compileAdvancedQuery(tokens, true) : undefined;
  const recall = advanced?.searchQuery ?? compileRecall(collectionName, config, search, exact);
  const eligibility = [...elasticQuery.compileFilters(tokens, audience) ?? [], ...filterClauses(collectionName, config, filters)];
  return {
    branch: compileIndexBranch({collectionName, config, reading, person, recall, exact, eventIntent}, eligibility),
    highlightFields: elasticQuery.compileHighlightFields(advanced ?? {snippetName: config.snippet, highlights: fieldHighlights(config, search, recall)}, recall),
    excludes: elasticQuery.getSourceExcludes(),
  };
}

function mergeHighlightFields(compiled: CompiledCollection[]): Record<string, SearchHighlightField> {
  const merged: Record<string, SearchHighlightField> = {};
  for (const [name, field] of compiled.flatMap(({highlightFields}) => Object.entries(highlightFields))) {
    const previous = merged[name]?.highlight_query;
    const query = field.highlight_query;
    merged[name] = {...field, highlight_query: previous && query ? anyOf([previous, query]) : query};
  }
  return merged;
}

export function compileSearchQuery(data: SearchQueryData): SearchRequest {
  const {collectionNames, reading, sort, offset, limit, searchAfter, filters} = data;
  const eventIntent = wantsUpcomingEvents(reading.search, filters);
  const compiled = collectionNames.map(collectionName => compileCollection(collectionName, data, eventIntent));
  return {
    index: collectionNames.map(searchIndexName),
    search_type: "dfs_query_then_fetch",
    from: offset,
    size: limit,
    ...(searchAfter && {search_after: searchAfter}),
    track_total_hits: true,
    query: {dis_max: {queries: compiled.map(({branch}) => branch)}},
    sort: searchSorts[sort],
    highlight: {fields: mergeHighlightFields(compiled), number_of_fragments: 1, fragment_size: 140, no_match_size: 140},
    _source: {excludes: [...new Set(compiled.flatMap(({excludes}) => excludes))]},
  };
}
