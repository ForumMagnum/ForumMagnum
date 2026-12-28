import { mergeSearchPageParams, searchPageStateFromSearch } from "../../components/search/searchPageUrl";
import { searchResultsRequest } from "../../components/search/searchResultsRequest";
import type { SearchIndexCollectionName } from "../../lib/search/searchUtil";
import { compileSearchQuery } from "../../server/search/elastic/ElasticAdditiveRanking";
import { readSearch } from "../../server/search/elastic/ElasticSearchReading";

const readMinKarma = (search: string) => searchPageStateFromSearch(search, "page").filters.minKarma;

const compile = (collectionName: SearchIndexCollectionName, minKarma?: number) => JSON.stringify(compileSearchQuery({
  collectionNames: [collectionName], reading: readSearch("test"), filters: {minKarma}, offset: 0, limit: 10,
}).query);

describe("Minimum karma search filter", () => {
  it("round-trips through the URL, including zero", () => {
    for (const minKarma of ["0", "50"]) {
      const state = searchPageStateFromSearch(`?minKarma=${minKarma}`, "page");
      expect(state.filters.minKarma).toBe(Number(minKarma));
      expect(mergeSearchPageParams("", state)).toBe(`minKarma=${minKarma}`);
    }
  });

  it("ignores malformed values", () => {
    for (const value of ["", "abc", "-5", "1.5", "99999999999999999999"]) {
      expect(readMinKarma(`?minKarma=${value}`)).toBeUndefined();
    }
  });

  it("is dropped when no chosen kind has karma", () => {
    const minKarmaFor = (kinds: string) => searchResultsRequest(searchPageStateFromSearch(`?minKarma=50&kinds=${kinds}`, "page")).filters.minKarma;
    expect(minKarmaFor("Sequences")).toBeUndefined();
    expect(minKarmaFor("Sequences,Posts")).toBe(50);
    expect(minKarmaFor("")).toBe(50);
  });

  it("filters each kind on the karma it shows", () => {
    for (const collectionName of ["Posts", "Comments", "Tags"] as const) {
      expect(compile(collectionName, 50)).toContain('{"range":{"baseScore":{"gte":50}}}');
      expect(compile(collectionName)).not.toContain('{"range":{"baseScore":{"gte":50}}}');
    }
    expect(compile("Users", 50)).toContain('{"range":{"karma":{"gte":50}}}');
    expect(compile("Sequences", 50)).toContain('{"match_none":{}}');
  });
});
