import type { SearchRequest, QueryDslQueryContainer } from "@elastic/elasticsearch/lib/api/types";
import { englishStopwords } from "./parseQuery";
import maxBy from "lodash/maxBy";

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

function spanConfidence(tokens: string[], start: number, length: number, candidate: PersonCandidate): PersonConfidence | undefined {
  const span = tokens.slice(start, start + length);
  const displayName = words(candidate.displayName);
  const slug = candidate.slug ? words(candidate.slug) : [];
  const names = [displayName, slug, candidate.username ? words(candidate.username) : []].filter(name => name.length);
  if (names.some(name => name.join(" ") === span.join(" "))) return "exact";
  const karma = candidate.karma ?? 0;
  if (karma < activeKarma && (candidate.commentCount ?? 0) < activeComments) return undefined;
  if (span.every(token => englishStopwords.has(token))) return undefined;
  const prominent = karma >= prominentKarma;
  const [token] = span;
  const compact = names.map(name => name.join(""));
  const single = length === 1 && token.length >= (prominent ? 2 : 3);
  if (single && prominent && displayName.length > 1 && token.length >= 4 && token === displayName[0]) return "strong";
  if (single && names.flat().includes(token)) return "weak";
  const misspelt = prominent && [displayName, slug].some(name => name.length === length && span.some((word, index) => word !== name[index])
    && span.every((word, index) => (length > 1 && index === length - 1 && word.length >= 3 && name[index].startsWith(word))
      || fuzzyWordMatch(word, name[index], span.some((other, otherIndex) => other === name[otherIndex]))));
  const begunWord = length === 1 && token.length >= 4 && [displayName, slug].some(name => name.join("").length > token.length && name.join("").startsWith(token));
  const begunQuery = start === 0 && length === tokens.length && [displayName, slug].some(name => compactPrefixMatch(span.join(""), name.join("")));
  if (misspelt || (prominent && (begunWord || begunQuery))) return "weak";
  if (single && ([...names.flat(), ...compact].some(word => word.startsWith(token)) || (token.length >= 4 && compact.some(name => name.includes(token))))) return "prefix";
  return undefined;
}

export function resolvePersonSearch(search: string, candidates: PersonCandidate[]): PersonSearch | undefined {
  const tokens = words(search);
  for (let length = tokens.length; length > 0; length--) {
    const matches = Array.from({length: tokens.length - length + 1}, (_, start) => candidates.flatMap((candidate, index) => {
      const confidence = spanConfidence(tokens, start, length, candidate);
      return confidence ? [{start, index, userId: candidate.objectID, confidence}] : [];
    })).flat();
    const best = maxBy(matches, ({confidence, index}) => (confidenceRank[confidence] * candidates.length) - index);
    if (best) return {
      candidates: matches.filter(({start}) => start === best.start).map(({userId, confidence}) => ({userId, confidence})),
      topic: [...tokens.slice(0, best.start), ...tokens.slice(best.start + length)].join(" "),
    };
  }
  return undefined;
}

export function compilePersonLookup(search: string): SearchRequest | undefined {
  const tokens = words(search);
  if (!tokens.length || tokens.length > 8) return undefined;
  const exactValues = new Set([search.trim()]);
  for (let start = 0; start < tokens.length; start++) {
    for (let end = start + 1; end <= tokens.length; end++) {
      for (const separator of [" ", "_", "-"]) exactValues.add(tokens.slice(start, end).join(separator));
    }
  }
  const joined = tokens.join(" ");
  const anchor = tokens.join("").slice(0, 4);
  const fragments = (minLength: number, maxLength = Infinity) => tokens
    .filter(token => token.length >= minLength && token.length <= maxLength && !englishStopwords.has(token))
    .flatMap(token => [
      {prefix: {"displayName.exact": {value: token}}},
      {prefix: {"slug.sort": {value: token, case_insensitive: true}}},
      {prefix: {"username.keyword": {value: token, case_insensitive: true}}},
      ...(token.length >= 4 ? ["displayName.sort", "slug.sort"].map(field => ({wildcard: {[field]: {value: `*${token}*`, case_insensitive: true}}})) : []),
    ]);
  const among = (accounts: QueryDslQueryContainer, should: QueryDslQueryContainer[]): QueryDslQueryContainer[] => should.length
    ? [{constant_score: {filter: {bool: {should, minimum_should_match: 1, filter: [accounts]}}}}] : [];
  return {
    index: "users",
    size: 100,
    query: {bool: {
      filter: [{term: {deleted: false}}, {term: {deleteContent: false}}],
      should: [
        ...[...exactValues].flatMap(value => ["displayName.sort", "slug.sort", "username.keyword"].map(field => ({
          term: {[field]: {value, case_insensitive: true, boost: 100}},
        }))),
        ...among({bool: {should: [{range: {karma: {gte: activeKarma}}}, {range: {commentCount: {gte: activeComments}}}]}}, fragments(3)),
        ...among({range: {karma: {gte: prominentKarma}}}, [
          ...(anchor.length === 4 ? ["displayName.sort", "slug.sort"].map(field => ({prefix: {[field]: {value: anchor, case_insensitive: true}}})) : []),
          ...["displayName.exact", "slug.exact"].map(field => ({match: {[field]: {query: joined, fuzziness: "AUTO", prefix_length: 1}}})),
          ...fragments(2, 2),
        ]),
      ],
      minimum_should_match: 1,
    }},
    sort: [{_score: {order: "desc"}}, {karma: "desc"}, {objectID: "asc"}],
    _source: ["objectID", "displayName", "slug", "karma", "username", "commentCount"],
  };
}
