import { getForumType, ThemeOptions } from './themeNames';
import { buildTheme } from './createThemeDefaults';
import type { ForumTypeString } from '../lib/instanceSettings';

export const isFriendlyUI = () => false

const themeCache = new Map<string,ThemeType>();

// Get a theme for the given theme options.
// NOTE: Somewhere downstream, this feeds into a JSS-compilation cache. It's
// important that, given the same theme options, this always return something
// reference-equal to other versions with the same theme options, or else there
// will be a memory leak on every pageload.
export const getForumTheme = (themeOptions: ThemeOptions, requestForumType: ForumTypeString): ThemeType => {
  const forumType = getForumType(themeOptions, requestForumType);
  const themeCacheKey = `${forumType}/${themeOptions.name}`;
  const cachedTheme = themeCache.get(themeCacheKey);
  if (cachedTheme) return cachedTheme;

  const theme = buildTheme(forumType, themeOptions);
  themeCache.set(themeCacheKey, theme);
  return theme;
}
