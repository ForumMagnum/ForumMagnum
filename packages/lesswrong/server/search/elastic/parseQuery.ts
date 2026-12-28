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

const prefixType = (prefix?: string): "not" | "user" | "tag" | undefined => {
  if (prefix === "-") return "not";
  if (prefix && userPrefixes.has(prefix)) return "user";
  if (prefix === "wikitag:" || prefix === "tag:") return "tag";
  return undefined;
};

const wordSeparators = /[-_\u2010-\u2014]/g;

const normalizeQuery = (query: string): string => query.trim()
  .replace(/[\u201c\u201d\u201e]/g, '"')
  .replace(/[\u2018\u2019]/g, "'");

export const parseQuery = (query: string): QueryParserResult => {
  query = normalizeQuery(query);

  const tokens: QueryToken[] = [];
  let isAdvanced = false;

  for (let matched = pattern.exec(query); matched; matched = pattern.exec(query)) {
    const prefixed = prefixType(matched[1]);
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

    if (prefixed) {
      type = prefixed;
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

export const positiveText = (query: string): string =>
  normalizeQuery(query).replace(pattern, (_match, prefix: string | undefined, token: string) =>
    prefixType(prefix) ? "" : (prefix ?? "") + token.replace(/^(["'])(.+)\1$/, "$2"));

export const englishStopwords = new Set([
  "a", "an", "and", "are", "as", "at", "be", "but", "by", "for", "if", "in", "into", "is", "it", "no", "not",
  "of", "on", "or", "such", "that", "the", "their", "then", "there", "these", "they", "this", "to", "was", "will", "with",
]);

export function contentTokens(search: string): string[] {
  const tokens = search.toLowerCase().replace(wordSeparators, " ").match(/[\p{L}\p{N}]+/gu) ?? [];
  return tokens.filter(token => !englishStopwords.has(token));
}

export function distinctContentWords(search: string): string[] {
  const words = search.toLowerCase().replace(wordSeparators, " ").split(/\s+/)
    .map(word => word.replace(/['\u2019].*$/u, "").replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(word => word && !englishStopwords.has(word));
  return [...new Set(words)];
}
