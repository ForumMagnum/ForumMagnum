import type {
  QueryDslQueryContainer,
  SearchHighlightField,
  SearchRequest,
  SortCombinations,
} from "@elastic/elasticsearch/lib/api/types";
import type { SearchFilterParams } from "@/lib/search/searchFilters";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import ElasticQuery, { CompiledQuery, QueryFilter, compileAuthorshipQuery } from "./ElasticQuery";
import { IndexConfig, collectionNameToConfig } from "./ElasticConfig";
import { contentTokens } from "./parseQuery";
import type { PersonSearch } from "./ElasticPersonSearch";
import { SearchReading, TextReading, matchText } from "./ElasticSearchReading";
import {
  RelationshipBranch,
  compoundTitleQuery,
  curatedFunctions,
  identifierQuery,
  identityFunctions,
  matchFunctions,
  popularityFunctions,
  relationshipBranches,
  relationshipScore,
  textFields,
  titleFunctions,
  titlePrefixQuery,
  wantsUpcomingEvents,
} from "./ElasticRankingHeuristics";

export interface SearchQueryData {
  collectionNames: SearchIndexCollectionName[];
  reading: SearchReading;
  offset: number;
  limit: number;
  filters: SearchFilterParams;
  preTag?: string;
  postTag?: string;
  person?: PersonSearch;
}

// Relevance first; date only breaks exact score ties.
const searchSort: SortCombinations[] = [
  {_score: {order: "desc"}},
  {publicDateMs: {order: "desc", missing: "_last", unmapped_type: "long"}},
  {objectID: "asc"},
  {_index: "asc"},
];

export function searchIndexName(collectionName: SearchIndexCollectionName): string {
  return collectionName.toLowerCase();
}

function minimumShouldMatch(search: string): string {
  return contentTokens(search).length >= 5 ? "60%" : "2<75%";
}

function textRecall({fields, title}: IndexConfig, search: string): QueryDslQueryContainer {
  const names = fields.map((field) => field.split("^")[0]);
  const main = names[0];
  const should: QueryDslQueryContainer[] = [
    {term: {objectID: {value: search}}},
    {multi_match: {
      query: search,
      fields: names.map(name => name === title ? `${name}^2` : name),
      type: "best_fields",
      fuzziness: 1,
      prefix_length: 2,
      max_expansions: 10,
      minimum_should_match: minimumShouldMatch(search),
    }},
    {multi_match: {
      query: search,
      fields: names.map((name) => `${name}.exact`),
      type: "phrase",
      slop: 2,
    }},
    {match_phrase_prefix: {[`${main}.exact`]: {query: search}}},
  ];
  if (title) should.push({multi_match: {
    query: search, fields: [`${title}^2`], fuzziness: "AUTO", prefix_length: 1,
    max_expansions: 10, minimum_should_match: minimumShouldMatch(search),
  }});
  return {bool: {should, minimum_should_match: 1}};
}

function userNameRecall(search: string, minimumShouldMatch: string): QueryDslQueryContainer {
  return {bool: {minimum_should_match: 1, should: [
    {term: {objectID: {value: search}}},
    {match: {"displayName.exact": {query: search, fuzziness: "AUTO", prefix_length: 1, minimum_should_match: minimumShouldMatch}}},
    {match_phrase_prefix: {"displayName.exact": {query: search}}},
  ]}};
}

function userRecall(config: IndexConfig, search: string): QueryDslQueryContainer {
  const profileFields = config.fields.map(field => field.split("^")[0]).filter(name => name !== "displayName");
  return {bool: {minimum_should_match: 1, should: [
    userNameRecall(search, minimumShouldMatch(search)),
    {multi_match: {query: search, fields: profileFields, minimum_should_match: minimumShouldMatch(search)}},
  ]}};
}

function compileRecall(collectionName: SearchIndexCollectionName, config: IndexConfig, search: string): QueryDslQueryContainer {
  if (!search) return {match_all: {}};
  return collectionName === "Users" ? userRecall(config, search) : textRecall(config, search);
}

function compileTopicalRecall(collectionName: SearchIndexCollectionName, config: IndexConfig, search: string, allowCompound: boolean): QueryDslQueryContainer {
  if (!search) return {match_none: {}};
  if (collectionName === "Users") return userNameRecall(search, "2<75%");
  const ordinary: QueryDslQueryContainer = {multi_match: {query: search, fields: textFields(config), fuzziness: 1, prefix_length: 2, max_expansions: 10, minimum_should_match: "2<75%"}};
  const compound = allowCompound ? compoundTitleQuery(config.title, search) : undefined;
  return compound ? {dis_max: {queries: [ordinary, compound], tie_breaker: 0}} : ordinary;
}

function compileHighlights(
  query: ElasticQuery,
  config: IndexConfig,
  search: string,
  recall: QueryDslQueryContainer,
  advanced?: CompiledQuery,
): Record<string, SearchHighlightField> {
  if (advanced) return query.compileHighlightFields(advanced, recall);
  // User recall queries names on displayName.exact, and require_field_match means
  // highlighting has to use the field the query actually targets.
  const highlights = search
    ? Object.fromEntries((config.highlight ?? []).map(name => [name === "displayName" ? `${name}.exact` : name, recall]))
    : undefined;
  return query.compileHighlightFields({snippetName: config.snippet, highlights}, recall);
}

interface BranchInput {
  collectionName: SearchIndexCollectionName;
  config: IndexConfig;
  reading: SearchReading;
  person?: PersonSearch;
  recall: QueryDslQueryContainer;
  eligibility: QueryDslQueryContainer[];
  eventIntent: boolean;
}

function compileInterpretation(input: BranchInput, relationships: RelationshipBranch[]): QueryDslQueryContainer {
  const {collectionName, config, reading, person, recall, eligibility, eventIntent} = input;
  const matchSearch = matchText(reading);
  const isText = reading.t === "Text";
  const tokenCount = isText ? reading.tokenCount : 0;
  const identity = reading.t === "Identifier" ? identifierQuery(collectionName, reading.identifier) : undefined;
  const outerFunctions = [
    ...identityFunctions(identity, isText ? reading.pastedId : undefined),
    ...(tokenCount ? titleFunctions(collectionName, config, matchSearch, tokenCount) : []),
    ...curatedFunctions(collectionName),
    ...popularityFunctions({collectionName, config, search: matchSearch, person, eventIntent, titleWord: tokenCount === 1}),
  ];

  // The recall union is a FILTER. Its title/name/relationship clauses cannot
  // increase BM25 or unlock popularity. A zero-score fallback admits recalled
  // documents lacking topical evidence without inventing text points.
  const inner: QueryDslQueryContainer = {function_score: {
    query: {bool: {
      should: [],
      filter: [...eligibility, recall],
      must: [{dis_max: {queries: [compileTopicalRecall(collectionName, config, matchSearch, isText), {match_all: {boost: 0}}]}}],
    }},
    functions: matchFunctions(collectionName, config, matchSearch, tokenCount, isText),
    score_mode: "sum", boost_mode: "replace",
  }};
  const outer: QueryDslQueryContainer = {function_score: {
    query: inner, functions: outerFunctions, score_mode: "sum", boost_mode: "sum",
  }};
  return relationships.length ? {bool: {should: [], must: [outer, relationshipScore(relationships)]}} : outer;
}

function compileRecallUnion({collectionName, config, reading, recall}: BranchInput, relationships: RelationshipBranch[]): QueryDslQueryContainer {
  if (reading.t === "Identifier") return identifierQuery(collectionName, reading.identifier) ?? {match_none: {}};
  const compound = reading.t === "Text" ? compoundTitleQuery(config.title, reading.search) : undefined;
  const titlePrefix = reading.t === "Text" ? titlePrefixQuery(config.title, reading.search) : undefined;
  return {bool: {
    should: [recall, ...(compound ? [compound] : []), ...(titlePrefix ? [titlePrefix] : []), ...relationships.map(branch => branch.query)], minimum_should_match: 1,
  }};
}

function compileIndexBranch(input: BranchInput): QueryDslQueryContainer {
  const {collectionName, config, person, reading, eligibility} = input;
  const relationships = person ? relationshipBranches(collectionName, config, person) : [];
  const interpretations = [compileInterpretation({...input, recall: compileRecallUnion(input, relationships)}, person?.topic ? [] : relationships)];
  if (person?.topic && relationships.length && reading.t === "Text") {
    interpretations.push(compileInterpretation({
      ...input, reading: {...reading, search: person.topic, tokenCount: contentTokens(person.topic).length},
      recall: {bool: {should: relationships.map(branch => branch.query), minimum_should_match: 1}},
    }, relationships));
  }
  return {bool: {should: [], filter: [{term: {_index: searchIndexName(collectionName)}}, ...eligibility], must: [{dis_max: {queries: interpretations, tie_breaker: 0}}]}};
}

function compileFilterParams({tagIds, tagMatch, authorIds, postTypes, events, publishedAfter, publishedBefore, af}: SearchFilterParams): QueryFilter[] {
  const filters: QueryFilter[] = [];
  if (tagIds?.length) filters.push({type: "tag", field: "tags", value: tagIds, match: tagMatch});
  if (authorIds?.length) filters.push({type: "author", field: "author", value: authorIds});
  if (postTypes?.length) filters.push({type: "postType", field: "postType", value: postTypes});
  if (events) filters.push({type: "facet", field: "isEvent", value: true, negated: events === "exclude"});
  if (publishedAfter !== undefined || publishedBefore !== undefined) {
    filters.push({type: "published", field: "publicDateMs", after: publishedAfter, before: publishedBefore});
  }
  if (af) filters.push({type: "alignmentForum", field: "af"});
  return filters;
}

/** Only plain text can name a person, and only indexes with profiles or authors use one */
export function personSearchApplies(reading: SearchReading, collectionNames: SearchIndexCollectionName[]): reading is TextReading {
  return reading.t === "Text" && !!reading.search
    && collectionNames.some(collectionName => collectionName === "Users" || !!compileAuthorshipQuery(collectionName, []));
}

export function compileSearchQuery({collectionNames, reading, offset, limit, filters, preTag, postTag, person}: SearchQueryData): SearchRequest {
  const highlightFields: Record<string, SearchHighlightField> = {};
  const excludes = new Set<string>();
  const queries: QueryDslQueryContainer[] = [];
  const {search} = reading;
  const tokens = reading.t === "Advanced" ? reading.tokens : [];
  const eventIntent = wantsUpcomingEvents(search, filters);
  const queryFilters = compileFilterParams(filters);
  for (const collectionName of collectionNames) {
    const config = collectionNameToConfig(collectionName);
    const elasticQuery = new ElasticQuery({index: searchIndexName(collectionName), search, filters: queryFilters, preTag, postTag});
    for (const field of elasticQuery.getSourceExcludes()) excludes.add(field);
    const advanced = reading.t === "Advanced" ? elasticQuery.compileAdvancedQuery(tokens, true) : undefined;
    const recall = advanced?.searchQuery ?? compileRecall(collectionName, config, search);
    for (const [name, highlight] of Object.entries(compileHighlights(elasticQuery, config, search, recall, advanced))) {
      const highlightQuery = highlight.highlight_query;
      const previous = highlightFields[name]?.highlight_query;
      highlightFields[name] = {
        ...highlight,
        highlight_query: previous && highlightQuery
          ? {bool: {should: [previous, highlightQuery], minimum_should_match: 1}}
          : highlightQuery,
      };
    }
    queries.push(compileIndexBranch({
      collectionName, config, reading, person,
      recall, eligibility: elasticQuery.compileFilters(tokens) ?? [], eventIntent,
    }));
  }
  return {
    index: collectionNames.map(searchIndexName),
    search_type: "dfs_query_then_fetch",
    from: offset,
    size: limit,
    track_total_hits: true,
    query: {dis_max: {queries}},
    sort: searchSort,
    highlight: {fields: highlightFields, number_of_fragments: 1, fragment_size: 140, no_match_size: 140},
    _source: {excludes: [...excludes]},
  };
}
