import { parseDocumentUrl, documentIdPattern, type SearchIdentifier } from "@/lib/routeChecks/documentUrl";
import { parseQuery, QueryToken } from "./parseQuery";

export type SearchReading =
  | {t: "Identifier", search: string, identifier: SearchIdentifier}
  | {t: "Advanced", search: string, tokens: QueryToken[]}
  | {t: "Text", search: string, pastedId?: string};

export function readSearch(rawSearch: string): SearchReading {
  const search = rawSearch.trim();
  const identifier = parseDocumentUrl(search, "search");
  if (identifier) return {t: "Identifier", search, identifier};
  const {isAdvanced, tokens} = parseQuery(search);
  if (isAdvanced) return {t: "Advanced", search, tokens};
  return {t: "Text", search, pastedId: documentIdPattern.test(search) ? search : undefined};
}

export function matchText(reading: SearchReading): string {
  return reading.t === "Advanced"
    ? reading.tokens.filter(token => token.type === "must" || token.type === "should").map(token => token.token).join(" ")
    : reading.search;
}
