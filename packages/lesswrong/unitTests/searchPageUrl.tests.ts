import { searchPageStateFromSearch } from "../components/search/searchPageUrl";

describe("searchPageStateFromSearch", () => {
  it("keeps every value of a repeated list parameter", () => {
    const state = searchPageStateFromSearch("?query=x&tags[]=a&tags[]=b&authors=c&authors=d", "page");
    expect(state.filters.tagIds).toStrictEqual(["a", "b"]);
    expect(state.filters.authorIds).toStrictEqual(["c", "d"]);
    expect(state.query).toBe("x");
  });
});
