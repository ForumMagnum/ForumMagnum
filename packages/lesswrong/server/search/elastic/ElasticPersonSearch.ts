import type { SearchRequest, QueryDslQueryContainer } from "@elastic/elasticsearch/lib/api/types";
import { englishStopwords } from "./parseQuery";
import { collectionNameToConfig } from "./ElasticConfig";
import orderBy from "lodash/orderBy";

export type PersonConfidence = "exact" | "strong" | "weak" | "prefix";

export interface PersonSearch {
  topic: string;
  candidates: {userId: string, confidence: PersonConfidence}[];
}

export interface PersonCandidate {
  objectID: string;
  displayName: string;
  slug?: string;
  username?: string;
  karma?: number;
  commentCount?: number;
}

const prominentKarma = 1000;
const activeKarma = 100;
const activeComments = 10;
const confidenceRank: Record<PersonConfidence, number> = {exact: 3, strong: 2, weak: 1, prefix: 0};

const words = (text: string) => (text.replace(/[-_]/g, " ").match(/[\p{L}\p{N}]+/gu) ?? []).map(word => word.toLowerCase());

function editDistance(a: string, b: string): number {
  const row = Array.from({length: b.length + 1}, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
}

function fuzzyWordMatch(token: string, word: string, exactNeighbour: boolean): boolean {
  if (token === word) return true;
  if (token.length < 4 || (token.length < 5 && !exactNeighbour)) return false;
  return editDistance(token, word) <= (token.length >= 8 ? 2 : 1);
}

function compactPrefixMatch(query: string, name: string): boolean {
  if (query.length < 4 || !name.startsWith(query.slice(0, 4))) return false;
  for (let skip = 4; skip <= query.length; skip++) {
    if ((name.slice(0, skip) + name.slice(skip + 1)).startsWith(query)) return true;
  }
  return false;
}

interface CandidateNames {
  displayName: string[];
  slug: string[];
  all: string[][];
}

interface NamedCandidate {
  candidate: PersonCandidate;
  names: CandidateNames;
}

interface SpanMatch {
  start: number;
  candidateRank: number;
  userId: string;
  confidence: PersonConfidence;
  rule: number;
}

function candidateNames({displayName, slug, username}: PersonCandidate): CandidateNames {
  const names = {displayName: words(displayName), slug: slug ? words(slug) : []};
  return {...names, all: [names.displayName, names.slug, username ? words(username) : []].filter(name => name.length)};
}

const isActive = ({karma, commentCount}: PersonCandidate) => (karma ?? 0) >= activeKarma || (commentCount ?? 0) >= activeComments;
const activeAccounts: QueryDslQueryContainer = {bool: {should: [{range: {karma: {gte: activeKarma}}}, {range: {commentCount: {gte: activeComments}}}]}};
const isStrongFirstName = (span: string[], {displayName}: CandidateNames) =>
  span.length === 1 && span[0].length >= 4 && displayName.length > 1 && span[0] === displayName[0];
const isNameWord = (token: string, {all}: CandidateNames) => all.flat().includes(token);

function isNamePrefix(token: string, {all}: CandidateNames): boolean {
  const compact = all.map(name => name.join(""));
  return [...all.flat(), ...compact].some(word => word.startsWith(token)) || (token.length >= 4 && compact.some(name => name.includes(token)));
}

const isTrailingPrefix = (span: string[], index: number, nameWord: string) =>
  span.length > 1 && index === span.length - 1 && span[index].length >= 3 && nameWord.startsWith(span[index]);

function isMisspeltName(span: string[], name: string[]): boolean {
  if (name.length !== span.length || span.every((word, index) => word === name[index])) return false;
  const exactNeighbour = span.some((word, index) => word === name[index]);
  return span.every((word, index) => isTrailingPrefix(span, index, name[index]) || fuzzyWordMatch(word, name[index], exactNeighbour));
}

const isBegunWord = ([token, ...rest]: string[], compactName: string) =>
  !rest.length && token.length >= 4 && compactName.length > token.length && compactName.startsWith(token);

type SpanRule = Pick<SpanMatch, "confidence" | "rule">;

// Of an account's spans with the same confidence, the one found by the earliest rule wins
function spanConfidence(span: string[], wholeQuery: boolean, {candidate, names}: NamedCandidate): SpanRule | undefined {
  const exactRule = names.all.findIndex(name => name.join(" ") === span.join(" "));
  if (exactRule >= 0) return {confidence: "exact", rule: exactRule};
  if (!isActive(candidate)) return undefined;
  const prominent = (candidate.karma ?? 0) >= prominentKarma;
  if (prominent && isStrongFirstName(span, names)) return {confidence: "strong", rule: 0};
  if (span.every(token => englishStopwords.has(token))) return undefined;
  const single = span.length === 1 && span[0].length >= (prominent ? 2 : 3);
  const looseNames = prominent ? [names.displayName, names.slug] : [];
  const weakRule = [
    single && isNameWord(span[0], names),
    isMisspeltName(span, looseNames[0] ?? []),
    isMisspeltName(span, looseNames[1] ?? []),
    looseNames.some(name => isBegunWord(span, name.join(""))),
    wholeQuery && looseNames.some(name => compactPrefixMatch(span.join(""), name.join(""))),
  ].indexOf(true);
  if (weakRule >= 0) return {confidence: "weak", rule: weakRule};
  if (single && isNamePrefix(span[0], names)) return {confidence: "prefix", rule: 0};
  return undefined;
}

function spanMatches(tokens: string[], start: number, length: number, named: NamedCandidate[]): SpanMatch[] {
  const span = tokens.slice(start, start + length);
  return named.flatMap((candidate, candidateRank) => {
    const match = spanConfidence(span, length === tokens.length, candidate);
    return match ? [{start, candidateRank, userId: candidate.candidate.objectID, ...match}] : [];
  });
}

export function resolvePersonSearch(search: string, candidates: PersonCandidate[]): PersonSearch | undefined {
  const tokens = words(search);
  const named = candidates.map(candidate => ({candidate, names: candidateNames(candidate)}));
  for (let length = tokens.length; length > 0; length--) {
    const matches = Array.from({length: tokens.length - length + 1}, (_, start) => spanMatches(tokens, start, length, named)).flat();
    const [best] = orderBy(matches, [({confidence}) => confidenceRank[confidence], "candidateRank", "rule", "start"], ["desc", "asc", "asc", "asc"]);
    if (best) return {
      candidates: matches.filter(({start}) => start === best.start).map(({userId, confidence}) => ({userId, confidence})),
      topic: [...tokens.slice(0, best.start), ...tokens.slice(best.start + length)].join(" "),
    };
  }
  return undefined;
}

function exactLookupValues(search: string, tokens: string[]): Set<string> {
  const sourceWords = [...search.matchAll(/[\p{L}\p{N}]+/gu)];
  const values = new Set([search.trim()]);
  for (let start = 0; start < tokens.length; start++) {
    for (let end = start + 1; end <= tokens.length; end++) {
      const lastWord = sourceWords[end - 1];
      values.add(search.slice(sourceWords[start].index, lastWord.index + lastWord[0].length));
      for (const separator of [" ", "_", "-"]) values.add(tokens.slice(start, end).join(separator));
    }
  }
  return values;
}

function nameFragmentClauses(token: string): QueryDslQueryContainer[] {
  return [
    {prefix: {"displayName.exact": {value: token}}},
    {prefix: {"slug.sort": {value: token, case_insensitive: true}}},
    {prefix: {"username.keyword": {value: token, case_insensitive: true}}},
    ...(token.length >= 4 ? ["displayName.sort", "slug.sort"].map(field => ({wildcard: {[field]: {value: `*${token}*`, case_insensitive: true}}})) : []),
  ];
}

function amongAccounts(accounts: QueryDslQueryContainer, should: QueryDslQueryContainer[]): QueryDslQueryContainer[] {
  return should.length ? [{constant_score: {filter: {bool: {should, minimum_should_match: 1, filter: [accounts]}}}}] : [];
}

const namePrefixes = (value: string) => ["displayName.sort", "slug.sort"].map(field => ({prefix: {[field]: {value, case_insensitive: true}}}));

export function compilePersonLookup(search: string): SearchRequest | undefined {
  const tokens = words(search);
  if (!tokens.length || tokens.length > 8) return undefined;
  const joined = tokens.join(" ");
  const anchor = tokens.join("").slice(0, 4);
  const fragmentTokens = tokens.filter(token => !englishStopwords.has(token));
  return {
    index: "users",
    size: 100,
    query: {bool: {
      filter: [...collectionNameToConfig("Users").filters ?? [], {term: {isReviewed: true}}],
      should: [
        ...[...exactLookupValues(search, tokens)].flatMap(value => ["displayName.sort", "slug.sort", "username.keyword"].map(field => ({
          term: {[field]: {value, case_insensitive: true, boost: 100}},
        }))),
        ...amongAccounts(activeAccounts, fragmentTokens.filter(token => token.length >= 3).flatMap(nameFragmentClauses)),
        ...amongAccounts({range: {karma: {gte: prominentKarma}}}, [
          ...(anchor.length === 4 ? namePrefixes(anchor) : []),
          ...tokens.filter(token => token.length >= 4).flatMap(namePrefixes),
          ...["displayName.exact", "slug.exact"].map(field => ({match: {[field]: {query: joined, fuzziness: "AUTO", prefix_length: 1}}})),
          ...fragmentTokens.filter(token => token.length === 2).flatMap(nameFragmentClauses),
        ]),
      ],
      minimum_should_match: 1,
    }},
    sort: [{_score: {order: "desc"}}, {karma: "desc"}, {objectID: "asc"}],
    _source: ["objectID", "displayName", "slug", "karma", "username", "commentCount"],
  };
}
