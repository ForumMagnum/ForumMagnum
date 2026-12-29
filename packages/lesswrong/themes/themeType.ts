// eslint-disable-next-line no-restricted-imports
import type { Color as MuiColorShades } from '@/lib/vendor/@material-ui/core/src';
import type { Transitions as MuiTransitions } from '@/lib/vendor/@material-ui/core/src/styles/transitions';
import type { ForumTypeString } from '../lib/instanceSettings';
import type { UnionOf } from '../lib/utils/typeGuardUtils';
import type { ZIndexMap } from './zIndexes';
import { userThemeNames, userThemeSettings, ThemeOptions } from './themeNames';
import type { defaultComponentPalette } from './defaultPalette';
import type { defaultTypography } from './createThemeDefaults';

type WidenLiteral<T> =
  T extends string ? string :
  T extends number ? number :
  T extends boolean ? boolean :
  T;

type DeepWiden<T> =
  T extends (...args: any[]) => any ? T :
  T extends readonly (infer U)[] ? DeepWiden<U>[] :
  T extends object ? { [K in keyof T]: DeepWiden<WidenLiteral<T[K]>> } :
  WidenLiteral<T>;

type ThemeTypography = DeepWiden<typeof defaultTypography>;

declare global {
  type ColorString = string;

  /**
   * UserThemeName represents a concrete theme name that can be directly mapped
   * to a stylesheet (eg; "default", "dark")
   */
  type UserThemeName = UnionOf<typeof userThemeNames>;

  /**
   * UserThemeSetting is a strict superset of UserThemeName which also includes
   * "abstract" themes which require some logic to be mapped to a stylesheet
   * (eg; "auto")
   */
  type UserThemeSetting = UnionOf<typeof userThemeSettings>;

  /**
   * Overridden forum type (for admins to quickly test AF and EA Forum themes).
   * This is the form of a partial forum-type=>forum-type mapping, where keys
   * are the actual forum you're visiting and values are the theme you want.
   * (So if you override this on LW, then go to AF it isn't overridden there,
   * and vise versa.)
   */
  type SiteThemeOverride = Partial<Record<ForumTypeString, ForumTypeString>>;

  type ThemeGreyscale = MuiColorShades & {
    0: ColorString,
    1000: ColorString,
    
    10: ColorString,
    20: ColorString,
    25: ColorString,
    30: ColorString,
    55: ColorString,
    60: ColorString,
    110: ColorString,
    120: ColorString,
    140: ColorString,
    250: ColorString,
    310: ColorString,
    315: ColorString,
    320: ColorString,
    340: ColorString,
    405: ColorString,
    410: ColorString,
    550: ColorString,
    620: ColorString,
    650: ColorString,
    680: ColorString,
    710: ColorString,
  }
  type ThemePalette = DeepWiden<ReturnType<typeof defaultComponentPalette>>;
  
  type ForumTypeFlags = {
    isLW: boolean,
    isAF: boolean,
  }
  
  type ThemeType = {
    forumType: ForumTypeString,
    themeOptions: ThemeOptions,
    dark: boolean,
    
    spacing: {
      mainLayoutPaddingTop: number,
    },
    palette: ThemePalette,
    typography: ThemeTypography,
    zIndexes: ZIndexMap,
    
    // Material-UI's shadows, by elevation. For our own styles, prefer
    // `theme.palette.boxShadow`.
    shadows: Record<0|1|2|3|6|8|10|12|16|24, string>,
    
    transitions: MuiTransitions,
  } & ForumTypeFlags;
}
