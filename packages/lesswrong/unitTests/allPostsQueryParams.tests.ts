import { getAllPostsRedirectUrl, normalizeAllPostsQuery } from '../components/posts/allPostsQueryParams';

const noSavedSettings = {
  allPostsTimeframe: null,
  allPostsSorting: null,
  allPostsFilter: null,
  allPostsShowLowKarma: null,
  allPostsIncludeEvents: null,
};

describe('normalizeAllPostsQuery', () => {
  it('keeps valid settings, in alphabetical order', () => {
    const normalizedQuery = normalizeAllPostsQuery({
      timeframe: "weekly",
      sortedBy: "top",
      limit: "100",
      karmaThreshold: "-1000",
      includeEvents: "true",
      filter: "linkpost",
      before: "2026-02-18",
      after: "2026-01-18",
    }, null);
    expect(Object.entries(normalizedQuery)).toEqual([
      ["after", "2026-01-18"],
      ["before", "2026-02-18"],
      ["filter", "linkpost"],
      ["includeEvents", "true"],
      ["karmaThreshold", "-1000"],
      ["limit", "100"],
      ["sortedBy", "top"],
      ["timeframe", "weekly"],
    ]);
  });

  it('drops parameters the page does not use', () => {
    expect(normalizeAllPostsQuery({ sortedBy: "top", view: "new", utm_source: "x" }, null)).toEqual({ sortedBy: "top" });
  });

  it('drops settings that have their default value', () => {
    expect(normalizeAllPostsQuery({
      filter: "all",
      sortedBy: "magic",
      timeframe: "daily",
      karmaThreshold: "-10",
      includeEvents: "false",
      includeShortform: "true",
      reverse: "false",
      frontpage: "false",
      unnominated: "false",
    }, null)).toEqual({});
    expect(normalizeAllPostsQuery({ filter: "all", sortedBy: "top" }, noSavedSettings)).toEqual({ sortedBy: "top" });
  });

  it('drops values the page does not recognize', () => {
    expect(normalizeAllPostsQuery({
      filter: "toString",
      sortedBy: "951851151",
      timeframe: "fortnightly",
      karmaThreshold: "low",
      includeEvents: "1001716604",
      limit: "0",
      reverse: "",
    }, null)).toEqual({});
  });

  it('drops repeated parameters', () => {
    expect(normalizeAllPostsQuery({ sortedBy: ["top", "new"], filter: "curated" }, null)).toEqual({ filter: "curated" });
  });

  it('reformats dates, and drops malformed ones', () => {
    expect(normalizeAllPostsQuery({ after: "2026-1-5", before: "2026-02-18T08:00:00.000Z" }, null))
      .toEqual({ after: "2026-01-05", before: "2026-02-18" });
    expect(normalizeAllPostsQuery({ after: "2026-13-01", before: "yesterday" }, null)).toEqual({});
  });

  it('drops a date range that ends before it starts', () => {
    expect(normalizeAllPostsQuery({ after: "2026-02-01", before: "2026-01-01", sortedBy: "top" }, null)).toEqual({ sortedBy: "top" });
    expect(normalizeAllPostsQuery({ after: "2026-01-01", before: "2026-01-01" }, null))
      .toEqual({ after: "2026-01-01", before: "2026-01-01" });
  });

  it('accepts the numbers and booleans that links are built from', () => {
    expect(normalizeAllPostsQuery({ karmaThreshold: -1000, includeEvents: true, limit: 100 }, null))
      .toEqual({ includeEvents: "true", karmaThreshold: "-1000", limit: "100" });
    expect(normalizeAllPostsQuery({ karmaThreshold: -10, includeEvents: false, sortedBy: undefined }, null)).toEqual({});
  });

  it('keeps a site-default value that overrides the viewer\'s saved setting', () => {
    const savedSettings = { ...noSavedSettings, allPostsSorting: "top", allPostsShowLowKarma: true, allPostsIncludeEvents: true };
    expect(normalizeAllPostsQuery({ sortedBy: "magic", karmaThreshold: "-10", includeEvents: "false", filter: "all" }, savedSettings))
      .toEqual({ includeEvents: "false", karmaThreshold: "-10", sortedBy: "magic" });
  });

  it('keeps a value that matches the viewer\'s saved setting but not the site default', () => {
    const savedSettings = { ...noSavedSettings, allPostsSorting: "top" };
    expect(normalizeAllPostsQuery({ sortedBy: "top" }, savedSettings)).toEqual({ sortedBy: "top" });
  });
});

describe('getAllPostsRedirectUrl', () => {
  it('returns null for canonical queries', () => {
    expect(getAllPostsRedirectUrl({}, null)).toBeNull();
    expect(getAllPostsRedirectUrl({ filter: "curated", sortedBy: "new", timeframe: "allTime" }, null)).toBeNull();
    expect(getAllPostsRedirectUrl({ after: "2018-01-01", before: "2019-01-01", limit: "100", timeframe: "allTime" }, null)).toBeNull();
  });

  it('does not redirect just to reorder the parameters', () => {
    expect(getAllPostsRedirectUrl({ timeframe: "allTime", sortedBy: "new" }, null)).toBeNull();
  });

  it('redirects to the canonical form', () => {
    expect(getAllPostsRedirectUrl({ timeframe: "allTime", filter: "all", sortedBy: "new" }, null)).toBe("/allPosts?sortedBy=new&timeframe=allTime");
    expect(getAllPostsRedirectUrl({ filter: "all" }, null)).toBe("/allPosts");
    expect(getAllPostsRedirectUrl({ filter: "asdf", sortedBy: "top" }, null)).toBe("/allPosts?sortedBy=top");
    expect(getAllPostsRedirectUrl({ sortedBy: ["top", "new"] }, null)).toBe("/allPosts");
    expect(getAllPostsRedirectUrl({ after: "2026-1-5", revision: "1.0.0" }, null)).toBe("/allPosts?after=2026-01-05");
  });
});
