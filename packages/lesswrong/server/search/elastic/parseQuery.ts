import trim from "lodash/trim";

export type QueryToken = {
  type: "should" | "must" | "not" | "user" | "tag",
  token: string,
}

export type QueryParserResult = {
  tokens: QueryToken[],
  isAdvanced: boolean,
}

const pattern = /(\w+:|-)?("[^"]*"|'[^']*'|[^\s]+)/g;

const userPrefixes = new Set(["user:", "from:", "author:"]);

const wordSeparators = /[-_\u2010-\u2014]/g;

const normalizeQuery = (query: string): string => query.trim()
  .replace(/[\u201c\u201d\u201e]/g, '"')
  .replace(/[\u2018\u2019]/g, "'");

export const parseQuery = (query: string): QueryParserResult => {
  query = normalizeQuery(query);

  const tokens: QueryToken[] = [];
  let isAdvanced = false;

  for (let matched = pattern.exec(query); matched; matched = pattern.exec(query)) {
    const prefix = matched[1];
    let token = matched[2];
    let type: QueryToken["type"] = "should";

    if (/^".+"$/.test(token)) {
      token = trim(token, '" ');
      type = "must";
      isAdvanced = true;
    } else if (/^'.+'$/.test(token)) {
      token = trim(token, "' ");
      type = "must";
      isAdvanced = true;
    }

    if (prefix === '-') {
      type = "not";
      isAdvanced = true;
    } else if (prefix && userPrefixes.has(prefix)) {
      type = "user";
      isAdvanced = true;
    } else if (prefix === "wikitag:" || prefix === "tag:") {
      type = "tag";
      isAdvanced = true;
    }

    // Replace dashes and underscores with spaces, and remove anything else that
    // isn't whitespace, a letter or a digit
    if (type !== "user" && type !== "tag") {
      token = token.replace(wordSeparators, " ").replace(/[^\p{L}\p{N}\s]/gu, "").trim();
    }

    tokens.push({type, token});
  }

  return {tokens, isAdvanced};
}

export const englishStopwords = new Set([
  "a", "an", "and", "are", "as", "at", "be", "but", "by", "for", "if", "in", "into", "is", "it", "no", "not",
  "of", "on", "or", "such", "that", "the", "their", "then", "there", "these", "they", "this", "to", "was", "will", "with",
]);

export function contentTokens(search: string): string[] {
  const tokens = search.toLowerCase().replace(wordSeparators, " ").match(/[\p{L}\p{N}]+/gu) ?? [];
  return tokens.filter(token => !englishStopwords.has(token));
}

/**
 * The distinct words the full-text analyzer makes of a search: one per run of
 * non-whitespace, cut at an apostrophe, so "AI's", "3.5" and "ai ai" are one.
 */
export function distinctContentWords(search: string): string[] {
  const words = search.toLowerCase().replace(wordSeparators, " ").split(/\s+/)
    .map(word => word.replace(/['\u2019].*$/u, "").replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(word => word && !englishStopwords.has(word));
  return [...new Set(words)];
}
