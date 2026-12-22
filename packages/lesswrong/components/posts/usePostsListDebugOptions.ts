import { useMemo } from 'react';
import moment from 'moment';
import { z } from 'zod';
import { POSTS_LIST_DEBUG_OPTIONS_COOKIE } from '@/lib/cookies/cookies';
import { frontpageScoringParamSpecs, isValidFrontpageScoringOverride, type FrontpageScoringParams } from '@/lib/scoring';
import { objectKeys } from '@/lib/utils/typeGuardUtils';
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { defaultPostsListDebugOptions, hasCustomDebugOptions, visitorScenarioOptions, type PostsListDebugOptions } from './postsListDebugContext';

const storedOptionsSchema = z.object({
  scenario: z.enum(visitorScenarioOptions.map(({ value }) => value)).catch(defaultPostsListDebugOptions.scenario),
  paramOverrides: z.record(z.string(), z.unknown()).catch({}),
}).catch({ scenario: defaultPostsListDebugOptions.scenario, paramOverrides: {} });

type ScoringDefaults = Partial<FrontpageScoringParams> | undefined;

const isStoredOverride = (name: keyof FrontpageScoringParams, value: unknown, defaults: ScoringDefaults): value is number =>
  isValidFrontpageScoringOverride(name, value) && value !== (defaults?.[name] ?? frontpageScoringParamSpecs[name].defaultValue);

// The cookie outlives the code that wrote it. A parameter can since have been
// removed, had its range narrowed or had its default changed, and the server
// rejects a query that has an override it doesn't accept. So whatever isn't a
// valid override anymore is dropped rather than passed on.
function parseStoredOptions(stored: unknown, defaults: ScoringDefaults): PostsListDebugOptions {
  const { scenario, paramOverrides } = storedOptionsSchema.parse(stored);
  const validParamOverrides = objectKeys(frontpageScoringParamSpecs).flatMap<[keyof FrontpageScoringParams, number]>(name => {
    const value = paramOverrides[name];
    return isStoredOverride(name, value, defaults) ? [[name, value]] : [];
  });
  return { scenario, paramOverrides: Object.fromEntries(validParamOverrides) };
}

export function usePostsListDebugOptions(defaults: ScoringDefaults): { options: PostsListDebugOptions, setOptions: (options: PostsListDebugOptions) => void } {
  const [cookies, setCookie, removeCookie] = useCookiesWithConsent([POSTS_LIST_DEBUG_OPTIONS_COOKIE]);
  const storedOptions = cookies[POSTS_LIST_DEBUG_OPTIONS_COOKIE];
  const options = useMemo(() => parseStoredOptions(storedOptions, defaults), [storedOptions, defaults]);

  const setOptions = (newOptions: PostsListDebugOptions) => {
    if (hasCustomDebugOptions(newOptions)) {
      setCookie(POSTS_LIST_DEBUG_OPTIONS_COOKIE, JSON.stringify(newOptions), {
        path: "/",
        expires: moment().add(2, "years").toDate(),
      });
    } else {
      removeCookie(POSTS_LIST_DEBUG_OPTIONS_COOKIE, { path: "/" });
    }
  };

  return { options, setOptions };
}
