import { getAllPostsRedirectUrl, normalizeAllPostsQuery } from '../components/posts/allPostsQueryParams';

const noSavedSettings = {
  allPostsTimeframe: null,
  allPostsSorting: null,
  allPostsFilter: null,
  allPostsShowLowKarma: null,
  allPostsIncludeEvents: null,
};

describe('normalizeAllPostsQuery', () => {
  it('narrows a longer range to one week and keeps settings in alphabetical order', () => {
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
      ["before", "2026-01-25"],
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
    expect(normalizeAllPostsQuery({ after: "2026-1-5" }, null))
      .toEqual({ after: "2026-01-05", before: "2026-01-06", timeframe: "daily" });
    expect(normalizeAllPostsQuery({ before: "2026-02-18T08:00:00.000Z" }, null))
      .toEqual({ after: "2026-02-17", before: "2026-02-18", timeframe: "daily" });
    expect(normalizeAllPostsQuery({ after: "2026-13-01", before: "yesterday" }, null)).toEqual({});
  });

  it('drops reversed ranges and expands an empty range to a full day', () => {
    expect(normalizeAllPostsQuery({ after: "2026-02-01", before: "2026-01-01", sortedBy: "top" }, null)).toEqual({ sortedBy: "top" });
    expect(normalizeAllPostsQuery({ after: "2026-01-01", before: "2026-01-01" }, null))
      .toEqual({ after: "2026-01-01", before: "2026-01-02", timeframe: "daily" });
  });

  it('selects the calendar period containing after when switching timeframes', () => {
    const dates = { after: "2024-02-29", before: "2024-03-01" };
    expect(normalizeAllPostsQuery({ ...dates, timeframe: "weekly" }, null))
      .toEqual({ after: "2024-02-25", before: "2024-03-03", timeframe: "weekly" });
    expect(normalizeAllPostsQuery({ ...dates, timeframe: "monthly" }, null))
      .toEqual({ after: "2024-02-01", before: "2024-03-01", timeframe: "monthly" });
    expect(normalizeAllPostsQuery({ ...dates, timeframe: "yearly" }, null))
      .toEqual({ after: "2024-01-01", before: "2025-01-01", timeframe: "yearly" });
    expect(normalizeAllPostsQuery({ ...dates, timeframe: "exponential" }, null))
      .toEqual({ timeframe: "exponential" });
  });

  it('returns to the same month or year after switching to weekly and back', () => {
    const march = { after: "2024-03-01", before: "2024-04-01", timeframe: "monthly" };
    const weekInMarch = normalizeAllPostsQuery({ ...march, timeframe: "weekly" }, null);
    expect(weekInMarch).toEqual({ after: "2024-03-03", before: "2024-03-10", timeframe: "weekly" });
    expect(normalizeAllPostsQuery({ ...weekInMarch, timeframe: "monthly" }, null)).toEqual(march);

    const year = { after: "2026-01-01", before: "2027-01-01", timeframe: "yearly" };
    const weekInYear = normalizeAllPostsQuery({ ...year, timeframe: "weekly" }, null);
    expect(normalizeAllPostsQuery({ ...weekInYear, timeframe: "yearly" }, null)).toEqual(year);
  });

  it('uses the saved timeframe only when the URL omits it, treating before as exclusive', () => {
    const savedSettings = { ...noSavedSettings, allPostsTimeframe: "yearly" };
    expect(normalizeAllPostsQuery({ before: "2025-01-01" }, savedSettings))
      .toEqual({ after: "2024-01-01", before: "2025-01-01", timeframe: "yearly" });
    expect(normalizeAllPostsQuery({ before: "2025-01-01", timeframe: "daily" }, savedSettings))
      .toEqual({ after: "2024-12-31", before: "2025-01-01", timeframe: "daily" });
  });

  it('keeps the dates of a URL without a timeframe when the saved timeframe has no calendar periods', () => {
    const savedSettings = { ...noSavedSettings, allPostsTimeframe: "allTime" };
    const dates = { after: "2026-01-05", before: "2026-01-06" };
    expect(normalizeAllPostsQuery(dates, savedSettings)).toEqual({ ...dates, timeframe: "daily" });
    expect(normalizeAllPostsQuery({ ...dates, timeframe: "allTime" }, savedSettings)).toEqual({ timeframe: "allTime" });
  });

  it('gives dated URLs the same meaning for every viewer', () => {
    const dates = { after: "2026-01-05", before: "2026-01-06" };
    const viewers = [null, ...["allTime", "daily", "yearly", "exponential"].map((allPostsTimeframe) => ({ ...noSavedSettings, allPostsTimeframe }))];
    for (const linkCreator of viewers) {
      const sharedQuery = normalizeAllPostsQuery({ ...dates, unnominated: true }, linkCreator);
      for (const viewer of viewers) {
        expect(getAllPostsRedirectUrl(sharedQuery, viewer)).toBeNull();
      }
    }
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
    expect(getAllPostsRedirectUrl({ after: "2018-01-01", before: "2019-01-01", limit: "100", timeframe: "yearly" }, null)).toBeNull();
  });

  it('does not redirect just to reorder the parameters', () => {
    expect(getAllPostsRedirectUrl({ timeframe: "allTime", sortedBy: "new" }, null)).toBeNull();
  });

  it('redirects to the canonical form', () => {
    expect(getAllPostsRedirectUrl({ timeframe: "allTime", filter: "all", sortedBy: "new" }, null)).toBe("/allPosts?sortedBy=new&timeframe=allTime");
    expect(getAllPostsRedirectUrl({ filter: "all" }, null)).toBe("/allPosts");
    expect(getAllPostsRedirectUrl({ filter: "asdf", sortedBy: "top" }, null)).toBe("/allPosts?sortedBy=top");
    expect(getAllPostsRedirectUrl({ sortedBy: ["top", "new"] }, null)).toBe("/allPosts");
    expect(getAllPostsRedirectUrl({ after: "2026-1-5", revision: "1.0.0" }, null)).toBe("/allPosts?after=2026-01-05&before=2026-01-06&timeframe=daily");
    expect(getAllPostsRedirectUrl({ after: "2018-01-01", before: "2019-01-01", limit: "100", timeframe: "allTime" }, null))
      .toBe("/allPosts?limit=100&timeframe=allTime");
  });
});
