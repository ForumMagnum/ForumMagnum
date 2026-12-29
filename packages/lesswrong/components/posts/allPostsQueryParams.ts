import moment from '@/lib/moment-timezone';
import isEqual from 'lodash/isEqual';
import mapValues from 'lodash/mapValues';
import sortBy from 'lodash/sortBy';
import { filters } from '@/lib/collections/posts/constants';
import { DEFAULT_LOW_KARMA_THRESHOLD, MAX_LOW_KARMA_THRESHOLD, POST_SORTING_MODES } from '@/lib/collections/posts/views';
import { TupleSet } from '@/lib/utils/typeGuardUtils';
import { timeframes, timeframeSettings, timeframeToTimeBlock, TimeframeType } from './timeframeUtils';

interface AllPostsSavedSettings {
  allPostsTimeframe: string|null
  allPostsSorting: string|null
  allPostsFilter: string|null
  allPostsShowLowKarma: boolean|null
  allPostsIncludeEvents: boolean|null
}

interface AllPostsDefaults {
  filter: string
  frontpage: boolean
  includeEvents: boolean
  includeShortform: boolean
  karmaThreshold: number
  reverse: boolean
  sortedBy: string
  timeframe: string
  unnominated: boolean
}

const siteDefaults: AllPostsDefaults = {
  filter: "all",
  frontpage: false,
  includeEvents: false,
  includeShortform: true,
  karmaThreshold: DEFAULT_LOW_KARMA_THRESHOLD,
  reverse: false,
  sortedBy: "magic",
  timeframe: "daily",
  unnominated: false,
};

/**
 * The settings that /allPosts uses for a viewer when the URL doesn't specify
 * them: the ones they saved by using the settings UI while logged in, or else
 * the site defaults.
 */
export function getAllPostsDefaults(savedSettings: AllPostsSavedSettings|null): AllPostsDefaults {
  return {
    ...siteDefaults,
    filter: savedSettings?.allPostsFilter || siteDefaults.filter,
    includeEvents: savedSettings?.allPostsIncludeEvents ?? siteDefaults.includeEvents,
    karmaThreshold: savedSettings?.allPostsShowLowKarma ? MAX_LOW_KARMA_THRESHOLD : siteDefaults.karmaThreshold,
    sortedBy: savedSettings?.allPostsSorting || siteDefaults.sortedBy,
    timeframe: savedSettings?.allPostsTimeframe || siteDefaults.timeframe,
  };
}

type ParamNormalizer = (value: string) => string|undefined;

function oneOf(allowedValues: readonly string[]): ParamNormalizer {
  return (value) => allowedValues.includes(value) ? value : undefined;
}

const booleanParam = oneOf(["true", "false"]);

function integerParam(value: string): string|undefined {
  const parsedValue = parseInt(value);
  return isNaN(parsedValue) ? undefined : String(parsedValue);
}

function positiveIntegerParam(value: string): string|undefined {
  const parsedValue = parseInt(value);
  return parsedValue > 0 ? String(parsedValue) : undefined;
}

const canonicalDateFormat = "YYYY-MM-DD";
const acceptedDateFormats = [canonicalDateFormat, "YYYY-M-D", "YYYY-MM-DDTHH:mm:ssZ", "YYYY-MM-DDTHH:mm:ss.SSSZ"];
const calendarTimeframes = new TupleSet(timeframes);

function dateParam(value: unknown): moment.Moment|undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const parsedDate = moment.utc(value, acceptedDateFormats, true);
  return parsedDate.isValid() ? parsedDate.startOf("day") : undefined;
}

const paramNormalizers: Record<string, ParamNormalizer> = {
  filter: oneOf(Object.keys(filters)),
  frontpage: booleanParam,
  includeEvents: booleanParam,
  includeShortform: booleanParam,
  karmaThreshold: integerParam,
  limit: positiveIntegerParam,
  reverse: booleanParam,
  sortedBy: oneOf([...POST_SORTING_MODES]),
  timeframe: oneOf(timeframeSettings),
  unnominated: booleanParam,
};

// Repeated parameters (which arrive as arrays) have no single value
function getSingleValue(value: unknown): string|undefined {
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return undefined;
}

const siteDefaultParams: Record<string, string> = mapValues(siteDefaults, String);

interface CalendarPeriod {
  after: string
  before: string
  timeframe: TimeframeType
}

/**
 * The calendar period that a query's dates select, with an inclusive after and
 * an exclusive before: the first period that starts in the given range, or else
 * the one that the range starts in. Null if the query has no usable dates, or if
 * it explicitly asks for a timeframe that isn't divided into calendar periods.
 * (Merely having saved such a timeframe doesn't override the dates in a URL.)
 */
function getCalendarPeriod(query: Record<string, unknown>, requestedTimeframe: string|undefined, savedTimeframe: string): CalendarPeriod|null {
  const defaultTimeframe = calendarTimeframes.has(savedTimeframe) ? savedTimeframe : siteDefaults.timeframe;
  const timeframe = requestedTimeframe ?? defaultTimeframe;
  if (!calendarTimeframes.has(timeframe)) {
    return null;
  }

  const after = dateParam(query.after);
  const before = dateParam(query.before);
  if (after && before && after.isAfter(before)) {
    return null;
  }
  const anchor = after ?? before?.clone().subtract(1, "day");
  if (!anchor) {
    return null;
  }

  const timeBlock = timeframeToTimeBlock[timeframe];
  const containingPeriodStart = anchor.clone().startOf(timeBlock);
  const nextPeriodStart = containingPeriodStart.clone().add(1, timeBlock);
  // The week containing the start of a month can start in the previous month,
  // so switching to weekly and back would change which month is shown.
  const nextPeriodStartsInRange = containingPeriodStart.isBefore(anchor) && !!before && nextPeriodStart.isBefore(before);
  const start = nextPeriodStartsInRange ? nextPeriodStart : containingPeriodStart;
  const end = start.clone().add(1, timeBlock);
  if (start.year() < 0 || end.year() > 9999) {
    return null;
  }
  return {
    after: start.format(canonicalDateFormat),
    before: end.format(canonicalDateFormat),
    timeframe,
  };
}

/**
 * Converts the query parameters of /allPosts to their canonical form, so that
 * each view of the page has one URL. Drops unused parameters, unrecognized
 * values and redundant defaults. Dates are expanded to one calendar period, and
 * always come with the timeframe that they're a period of. Returns keys in
 * alphabetical order for both parsed query strings and values passed to
 * QueryLink.
 */
export function normalizeAllPostsQuery(query: Record<string, unknown>, savedSettings: AllPostsSavedSettings|null): Record<string, string> {
  const viewerDefaultParams: Record<string, string> = mapValues(getAllPostsDefaults(savedSettings), String);
  const normalizedEntries = Object.entries(paramNormalizers).flatMap(([name, normalizeParam]) => {
    const value = getSingleValue(query[name]);
    const normalizedValue = value === undefined ? undefined : normalizeParam(value);
    // A setting is only left out of the URL when leaving it out can't change
    // what anyone sees: it has to match the site default (so that the URL
    // shows the same thing to whoever it's shared with) and the viewer's own
    // default (which it would otherwise be overriding).
    const isRedundant = normalizedValue === siteDefaultParams[name] && normalizedValue === viewerDefaultParams[name];
    return (normalizedValue === undefined || isRedundant) ? [] : [[name, normalizedValue]];
  });
  const normalizedQuery: Record<string, string> = Object.fromEntries(normalizedEntries);

  const calendarPeriod = getCalendarPeriod(query, normalizedQuery.timeframe, viewerDefaultParams.timeframe);
  const canonicalEntries = Object.entries({ ...normalizedQuery, ...calendarPeriod });
  return Object.fromEntries(sortBy(canonicalEntries, ([name]) => name));
}

/**
 * If the query parameters of a request for /allPosts aren't in canonical form,
 * returns the URL to redirect to. Returns null if they are. Parameter order is
 * ignored: when middleware redirects to the same path, Vercel puts the
 * redirect target's parameters back into the request's order, so a redirect
 * that only reorders them would redirect to itself forever.
 */
export function getAllPostsRedirectUrl(searchParams: Record<string, string|string[]|undefined>, savedSettings: AllPostsSavedSettings|null): string|null {
  const requestedEntries = Object.entries(searchParams).flatMap(([name, value]) => [value].flat().map((singleValue) => [name, singleValue]));
  const normalizedQuery = normalizeAllPostsQuery(searchParams, savedSettings);
  if (isEqual(sortBy(requestedEntries, ([name]) => name), Object.entries(normalizedQuery))) {
    return null;
  }
  const normalizedSearch = new URLSearchParams(normalizedQuery).toString();
  return normalizedSearch ? `/allPosts?${normalizedSearch}` : "/allPosts";
}
