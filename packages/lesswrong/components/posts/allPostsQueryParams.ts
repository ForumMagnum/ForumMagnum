import moment from '@/lib/moment-timezone';
import { filters } from '@/lib/collections/posts/constants';
import { DEFAULT_LOW_KARMA_THRESHOLD, MAX_LOW_KARMA_THRESHOLD, POST_SORTING_MODES } from '@/lib/collections/posts/views';
import { returnIfValidNumber } from '@/lib/utils/typeGuardUtils';
import { timeframeSettings } from './timeframeUtils';

type SearchParamValue = string | string[] | undefined;

const allowedValuesByParam: Record<string, readonly string[]> = {
  sortedBy: [...POST_SORTING_MODES],
  timeframe: timeframeSettings,
  filter: Object.keys(filters),
};

const dateParams = ["after", "before"];

// Empty values count as absent, since AllPostsPage falls back to defaults for
// them. Repeated parameters (which arrive as arrays) are invalid.
function isAllowedValue(value: SearchParamValue, allowedValues: readonly string[]): boolean {
  return !value || (typeof value === "string" && allowedValues.includes(value));
}

function isValidDate(value: SearchParamValue): boolean {
  return !value || (typeof value === "string" && moment.utc(value, "YYYY-MM-DD", true).isValid());
}

/**
 * Checks the query parameters of /allPosts for values the page can't handle,
 * returning an error message for the first invalid one, or null if they're all
 * valid. Invalid values mostly come from scrapers that mangle the parameters of
 * valid URLs; rejecting them up front gives those requests a 400 instead of a
 * client-side crash.
 */
export function getAllPostsQueryParamsError(searchParams: Record<string, SearchParamValue>): string|null {
  for (const [param, allowedValues] of Object.entries(allowedValuesByParam)) {
    if (!isAllowedValue(searchParams[param], allowedValues)) {
      return `Invalid value for "${param}". Expected one of: ${allowedValues.join(", ")}.`;
    }
  }
  for (const param of dateParams) {
    if (!isValidDate(searchParams[param])) {
      return `Invalid value for "${param}". Expected a date in YYYY-MM-DD format.`;
    }
  }
  // The timeframe lists can't render a date range that ends before it starts
  const { after, before } = searchParams;
  if (typeof after === "string" && typeof before === "string" && after && before
    && moment.utc(after).isAfter(moment.utc(before))
  ) {
    return `"after" must not be later than "before".`;
  }
  return null;
}

export const ALL_TIME_POSTS_LIMIT = 50;

export function getAllPostsUrl(query: Record<string, string>) {
  return `/allPosts?${new URLSearchParams(query)}`;
}

export interface AllPostsSettings {
  currentTimeframe: string,
  currentSorting: PostSortingMode,
  currentFilter: string,
  currentShowLowKarma: boolean,
  currentIncludeEvents: boolean,
}

export function getAllPostsSettings(query: Record<string, string>, currentUser: UsersCurrent|null): AllPostsSettings {
  return {
    currentTimeframe: query.timeframe || currentUser?.allPostsTimeframe || 'daily',
    currentSorting: (query.sortedBy || currentUser?.allPostsSorting || 'magic') as PostSortingMode,
    currentFilter: query.filter || currentUser?.allPostsFilter || 'all',
    currentShowLowKarma: (parseInt(query.karmaThreshold) === MAX_LOW_KARMA_THRESHOLD) || currentUser?.allPostsShowLowKarma || false,
    currentIncludeEvents: (query.includeEvents === 'true') || currentUser?.allPostsIncludeEvents || false,
  };
}

export function getAllPostsBaseTerms(
  query: Record<string, string>,
  {currentSorting, currentFilter, currentShowLowKarma, currentIncludeEvents}: AllPostsSettings,
): PostsViewTerms {
  return {
    view: 'default',
    karmaThreshold: returnIfValidNumber(query.karmaThreshold) ?? (currentShowLowKarma
      ? MAX_LOW_KARMA_THRESHOLD
      : DEFAULT_LOW_KARMA_THRESHOLD),
    excludeEvents: !currentIncludeEvents && currentFilter !== "events",
    filter: currentFilter,
    sortedBy: currentSorting,
    after: query.after,
    before: query.before,
    requiredUnnominated: query.unnominated === 'true',
    requiredFrontpage: query.frontpage === 'true',
  };
}
