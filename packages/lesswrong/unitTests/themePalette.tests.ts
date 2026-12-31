import { getForumTheme } from '../themes/forumTheme';
import { getTailwindThemeCss, getThemeVariables } from '@/themes/tailwindTheme';
import { compile } from 'tailwindcss';
import { topLevelStyleDefinitions } from '@/components/hooks/defineStyles';
import type { JssStyles } from '@/lib/jssStyles';
import fs from "fs";
import path from "path";

// Mock defineStyles and withAddStyles to add some extra correctness checks:
// That every call to defineStyles has a unique name and a unique stylesheet.
const mockNamesUsed = new Set<string>();
const mockStyleFnsUsed = new Set<any>();
jest.mock("../components/hooks/useStyles", () => {
  const originalModule = jest.requireActual('../components/hooks/useStyles');
  const wrappedDefineStyles = jest.fn((name, styles, options) => {
    if (mockNamesUsed.has(name)) {
      throw new Error(`Style name ${name} is reused in multiple defineStyles calls; this will break if both are on the page simultaneously`);
    }
    mockNamesUsed.add(name);
    if (mockStyleFnsUsed.has(styles)) {
      throw new Error(`Style ${name} has a reused stylesheet; this will lead to duplicate styles in the page. Reuse the result of calling defineStyles, not the function passed into it.`);
    }
    mockStyleFnsUsed.add(styles);
    return originalModule.defineStyles(name, styles, options);
  });
  return {
    __esModule: true,
    ...originalModule,
    defineStyles: wrappedDefineStyles,
  };
});
jest.mock("@/components/hooks/defineStyles", () => {
  const originalModule = jest.requireActual("@/components/hooks/defineStyles");
  return {
    ...originalModule,
    safeForDarkMode: (color: string) => `light-dark(${color},${color})`,
  };
});

function enumerateFiles(dirPath: string): string[] {
  let fileList: string[] = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      fileList = fileList.concat(enumerateFiles(fullPath));
    } else if (entry.isFile()) {
      fileList.push(fullPath);
    }
  }

  return fileList;
}

function importAllFilesWithStyles() {
  const defineStylesRegex = /defineStyles\s*\(\s*["'](\w+)["']/gm;
  const registerComponentRegex = /registerComponent\s*(<\s*\w*\s*>)?\s*\(\s*["'](\w+)["']/gm;
  const componentRoots = ["packages/lesswrong/components", "app"];
  const filesWithStyles = componentRoots
    .flatMap(enumerateFiles)
    .filter(path => {
      const fileContents = fs.readFileSync(path, "utf-8");
      return !!(defineStylesRegex.exec(fileContents) || registerComponentRegex.exec(fileContents));
    });
  for (const file of filesWithStyles) {
    //eslint-disable-next-line import/no-dynamic-require
    require('../../../' + file);
  }
}

beforeAll(() => {
  importAllFilesWithStyles();
});

describe('JSS', () => {
  /**
   * Check that component styles use only colors that either come from the theme,
   * or change in dark mode. It is okay to use non-palette colors in ways that are
   * conditinal on being in dark mode, eg
   *    `theme.palette.type==="dark" ? "#123456" : theme.palette.panelBackground.default`
   * or
   *    `theme.palette.type==="dark" ? "#123456" : "#abcdef"
   * since the main purpose of this test is to make sure you don't forget about
   * dark mode and accidentally make something black-on-black.
   */
  it('uses only colors that come from the theme palette or change in dark mode', () => {
    const lightTheme = getForumTheme({name: "default", siteThemeOverride: {}}, "LessWrong");
    const darkTheme = getForumTheme({name: "dark", siteThemeOverride: {}}, "LessWrong");
    const stubbedLightTheme = replacePaletteWithStubs(lightTheme);
    const stubbedDarkTheme = replacePaletteWithStubs(darkTheme);
    let nonPaletteColors: string[] = [];

    for (const name in topLevelStyleDefinitions) {
      try {
        const styleGetter = topLevelStyleDefinitions[name].styles;
        const lightModeStyles = styleGetter(stubbedLightTheme);
        const darkModeStyles = styleGetter(stubbedDarkTheme);
        if (lightModeStyles && !topLevelStyleDefinitions[name].options?.allowNonThemeColors) {
          assertNoNonPaletteColors(name, lightModeStyles, darkModeStyles, nonPaletteColors);
        }
      } catch (e) {
        throw new Error("Error getting styles for component " + name + ": " + e);
      }
    }

    if (nonPaletteColors.length > 0) {
      // eslint-disable-next-line no-console
      console.error(`Non-palette colors in JSS styles:\n${nonPaletteColors.join("\n")}`);
      // eslint-disable-next-line no-console
      console.error("To prevent black-on-black text, use either a theme palette color, or check for dark mode with light-dark(#123,#edf). Or disable the warning for this component by passing {allowNonThemeColors: true} in the stylesheet options.");
      nonPaletteColors.length.should.equal(0);
    }
  });

  /**
   * Check that CSS selectors referencing other components' class names (like
   * `'& .ComponentName-styleKey'` in JSS, or `[&_.ComponentName-styleKey]:p-4`
   * in Tailwind) point to class names that actually exist: either a style key
   * in a defineStyles block, or in the case of a component that's styled with
   * Tailwind, a class name that's written out on an element. When it's removed
   * from there but a selector still references it, the selector silently stops
   * matching.
   */
  it('cross-component CSS class references point to existing styles', () => {
    const theme = getForumTheme({name: "default", siteThemeOverride: {}}, "LessWrong");

    // Build a set of all valid CSS class names (ComponentName-styleKey)
    const validClassNames = new Set<string>();
    for (const name in topLevelStyleDefinitions) {
      try {
        const styles = topLevelStyleDefinitions[name].styles(theme);
        if (styles) {
          for (const key of Object.keys(styles)) {
            validClassNames.add(`${name}-${key}`);
          }
        }
      } catch (e) {
        // Skip components whose styles throw during evaluation
      }
    }

    const componentRoots = ["packages/lesswrong/components", "app"];
    const sourceFiles = componentRoots
      .flatMap(enumerateFiles)
      .filter(f => f.endsWith('.tsx') || f.endsWith('.ts'));

    const componentNames = new Set(Object.keys(topLevelStyleDefinitions));
    const literalClassPattern = /(?<![.\w-])([A-Z][a-zA-Z0-9]*)-[a-zA-Z][a-zA-Z0-9]*(?![\w-])/g;
    for (const file of sourceFiles) {
      for (const [className, componentName] of fs.readFileSync(file, 'utf-8').matchAll(literalClassPattern)) {
        componentNames.add(componentName);
        validClassNames.add(className);
      }
    }

    // Scan source files for CSS selectors referencing ComponentName-styleKey

    // Match .ComponentName-styleKey in CSS selector strings
    const crossRefPattern = /\.([A-Z][a-zA-Z0-9]*)-([a-zA-Z][a-zA-Z0-9]*)/g;
    const brokenRefs: string[] = [];

    for (const file of sourceFiles) {
      const contents = fs.readFileSync(file, 'utf-8');
      let match;
      while ((match = crossRefPattern.exec(contents)) !== null) {
        const componentName = match[1];
        const styleKey = match[2];
        const className = `${componentName}-${styleKey}`;

        // Only check names where the component prefix is that of some class
        if (componentNames.has(componentName) && !validClassNames.has(className)) {
          const alternatives = [...validClassNames].filter(name => name.startsWith(`${componentName}-`));
          brokenRefs.push(`  ${file}: .${className} (${componentName} has: ${alternatives.join(', ')})`);
        }
      }
    }

    if (brokenRefs.length > 0) {
      // eslint-disable-next-line no-console
      console.error(`Broken cross-component CSS class references (these selectors will silently fail to match):\n${brokenRefs.join("\n")}`);
      brokenRefs.length.should.equal(0);
    }
  });
});

describe('theme variables', () => {
  /**
   * If the name of a variable is misspelled, the property is silently left at
   * its inherited or initial value.
   */
  it('are defined if something refers to them', () => {
    const theme = getForumTheme({name: "default", siteThemeOverride: {}}, "LessWrong");
    const source = ["packages/lesswrong/components", "packages/lesswrong/themes", "app"]
      .flatMap(enumerateFiles)
      .filter(file => /\.(tsx?|css)$/.test(file))
      .map(file => fs.readFileSync(file, 'utf-8'))
      .join("\n");
    const setByComponents = [...source.matchAll(/(--lw-[\w-]+)['"]?\]?:/g)].map(([, name]) => name);
    const definedVariables = new Set([...Object.keys(getThemeVariables(theme)), ...setByComponents]);
    const referencedVariables = new Set([...source.matchAll(/--lw-[\w-]+/g)].map(([name]) => name));
    expect([...referencedVariables].filter(name => !definedVariables.has(name))).toEqual([]);
  });
});

describe('Tailwind', () => {
  /**
   * Tailwind's rules are global and unprefixed, so if one of our other
   * stylesheets has a rule for a class with the same name as a utility, each
   * styles the other's elements. (JSS can't collide; its classes are named
   * Component-key.) Names that are taken go in tailwindBlockedUtilities.
   */
  it("has no utilities named like classes in our other stylesheets", async () => {
    const theme = getForumTheme({name: "default", siteThemeOverride: {}}, "LessWrong");
    const classNamesInOtherStylesheets = ["packages/lesswrong/components", "ckEditor/src", "ckEditor/theme"]
      .flatMap(enumerateFiles)
      .filter(file => file.endsWith('.css'))
      .flatMap(file => [...fs.readFileSync(file, 'utf-8').replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/\.(-?[_a-zA-Z][\w-]*)(?=[^{}]*\{)/g)])
      .map(([, className]) => className);
    const compiler = await compile(`${getTailwindThemeCss(theme)}\n@tailwind utilities;`);
    const tailwindCss = compiler.build([...new Set(classNamesInOtherStylesheets)]);
    const utilityNames = [...tailwindCss.matchAll(/^\.([\w-]+) \{/gm)].map(([, className]) => className);

    // CKEditor's sidebar is hidden with a `hidden` class, which means the same thing
    expect(utilityNames).toEqual(["hidden"]);
  });

  /**
   * The Tailwind counterpart of the check for JSS colors above. Colors from the
   * theme are always fine, so the risk is colors in arbitrary values. If a color
   * is meant to be the same in both modes, put the class in a call to
   * `safeForDarkMode`; or if a whole file is like that, a comment that starts
   * with "allowNonThemeColors" exempts it. This doesn't look at emails, since
   * they don't have a dark mode.
   */
  it('arbitrary colors change in dark mode', () => {
    const fixedColorClassNames = ["packages/lesswrong/components", "app"]
      .flatMap(enumerateFiles)
      .filter(file => file.endsWith('.tsx') || file.endsWith('.ts'))
      .map(file => fs.readFileSync(file, 'utf-8'))
      .filter(contents => !/^\/\/ allowNonThemeColors\b/m.test(contents))
      .flatMap(contents => [...contents.replace(/safeForDarkMode\("[^"]*"\)/g, "").matchAll(/(?<![^\s"'`])[a-z@*[][^\s"'`]*\[[^\s"'`]*(#[0-9a-fA-F]{3}|(rgb|hsl)a?\()[^\s"`]*/g)])
      .map(([className]) => className)
      .filter(className => !className.includes("light-dark("));
    expect(fixedColorClassNames).toEqual([]);
  });
});

function assertNoNonPaletteColors(componentName: string, lightModeStyles: JssStyles, darkModeStyles: JssStyles, outNonPaletteColors: string[]) {
  if (!lightModeStyles || !darkModeStyles) {
    throw new Error("Nullish styles for component " + componentName);
  }
  for (let key of Object.keys(lightModeStyles)) {
    assertNoNonPaletteColorsRec(componentName, key, lightModeStyles[key], darkModeStyles[key], outNonPaletteColors);
  }
}

function assertNoNonPaletteColorsRec(componentName: string, path: string, lightModeStyleFragment: any, darkModeStyleFragment: any, outNonPaletteColors: string[]) {
  if (typeof lightModeStyleFragment === "string") {
    const mentionedColor = stringMentionsAnyColor(lightModeStyleFragment);
    if (mentionedColor && lightModeStyleFragment === darkModeStyleFragment && !lightModeStyleFragment.includes("light-dark")) {
      outNonPaletteColors.push(`Color for ${componentName} at ${path} (${lightModeStyleFragment}) is the same in light mode and dark mode. `);
    }
  } else if (typeof lightModeStyleFragment === "object") {
    if (!lightModeStyleFragment || !darkModeStyleFragment) {
      throw new Error("Nullish style fragment for component " + componentName + " at " + path);
    }
    for (let key of Object.keys(lightModeStyleFragment)) {
      assertNoNonPaletteColorsRec(componentName, `${path}.${key}`, lightModeStyleFragment[key], darkModeStyleFragment[key], outNonPaletteColors);
    }
  }
}

function replacePaletteWithStubs(theme: ThemeType): ThemeType {
  function objReplaceColors(obj: any, replacement: string) {
    if (typeof obj === 'string') {
      if (stringMentionsAnyColor(obj))
        return replacement;
      else
        return obj;
    } else if (typeof obj === 'object') {
      let result: typeof obj = {};
      for (let key of Object.keys(obj)) {
        result[key] = objReplaceColors(obj[key], replacement);
      }
      return result;
    } else {
      return obj;
    }
  }
  
  return {
    ...theme,
    typography: objReplaceColors(theme.typography, "fakecolor"),
    shadows: objReplaceColors(theme.shadows, "fakecolor"),
    palette: {
      ...objReplaceColors(theme.palette, "fakecolor"),
      greyAlpha: ()=>"fakecolor",
      inverseGreyAlpha: ()=>"fakecolor",
      primaryAlpha: ()=>"fakecolor",
      boxShadowColor: ()=>"fakecolor",
      greyBorder: ()=>"fakecolor",
    },
  };
}

const colorWords = ["white","black","red","grey","gray"];
function stringMentionsAnyColor(str: string): string | null {
  if (!!str.match(/rgba?\(/)
    || !!str.match(/#[0-9a-fA-F]{6}/)
    || !!str.match(/#[0-9a-fA-F]{3}/)
  ) {
    return `color literal (${str})`;
  }
  for (let colorWord of colorWords) {
    if (new RegExp(`\\b${colorWord}\\b`).test(str))
      return `color word (${str})`;
  }
  if (str.match(/theme/)) {
    return '"theme"'; // Usually suggests a typo with trying to string-interpolate
  }
  return null;
}
