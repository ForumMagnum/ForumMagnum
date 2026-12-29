import type { StyleDefinition } from "../server/styleGeneration";
import sortBy from "lodash/sortBy";
import { getJss } from "@/lib/jssStyles";
import { getTailwindPaletteVariables } from "@/themes/tailwindTheme";
import { SheetsRegistry } from 'jss';
import keyBy from "lodash/keyBy";

function stylesToStylesheet(allStyles: Record<string,StyleDefinition>, theme: ThemeType): string {
  const stylesByName = sortBy(Object.keys(allStyles), n=>n);
  const stylesByNameAndPriority = sortBy(stylesByName, n=>allStyles[n].options?.stylePriority ?? 0);

  const _jss = getJss();
  const sheetsRegistry = new SheetsRegistry();
  stylesByNameAndPriority.map(name => {
    const styles = allStyles[name].styles(theme);
    const sheet = _jss.createStyleSheet(styles, {
      generateId: (rule) => {
        if (rule.type === 'keyframes') {
          return (rule as AnyBecauseHard).name;
        }
        return `${name}-${rule.key}`;
      },
    });
    sheetsRegistry.add(sheet);
  }).join("\n");
  return sheetsRegistry.toString();
}

/**
 * Replace each call to the CSS function `functionName`, using a parser that
 * handles nested parentheses, which a regex wouldn't. The replacer is given the
 * call's first argument and the text of the remaining arguments, if any. Only
 * the outermost calls are visited; a replacer that may be given a nested call
 * has to recurse.
 */
export function replaceCssFunctionCalls(
  css: string,
  functionName: string,
  replacer: (firstArgument: string, remainingArguments: string|null) => string,
): string {
  const callStart = `${functionName}(`;
  let result = "";
  let startIndex = 0;

  while (true) {
    const matchIndex = css.indexOf(callStart, startIndex);
    if (matchIndex === -1) {
      return result + css.slice(startIndex);
    }

    result += css.slice(startIndex, matchIndex);

    let depth = 1;
    let firstArgumentEnd = -1;
    let endIndex = matchIndex + callStart.length;

    for (; endIndex < css.length; endIndex++) {
      const character = css[endIndex];

      if (character === "(") {
        depth += 1;
      } else if (character === ")") {
        depth -= 1;
        if (depth === 0) {
          break;
        }
      } else if (character === "," && depth === 1 && firstArgumentEnd === -1) {
        firstArgumentEnd = endIndex;
      }
    }

    if (depth !== 0) {
      return result + css.slice(matchIndex);
    }

    const argumentsStart = matchIndex + callStart.length;
    const firstArgument = css.slice(argumentsStart, firstArgumentEnd === -1 ? endIndex : firstArgumentEnd).trim();
    const remainingArguments = firstArgumentEnd === -1 ? null : css.slice(firstArgumentEnd + 1, endIndex).trim();
    result += replacer(firstArgument, remainingArguments);
    startIndex = endIndex + 1;
  }
}

export function replaceLightDarkWithLightModeColor(stylesheet: string): string {
  return replaceCssFunctionCalls(stylesheet, "light-dark", replaceLightDarkWithLightModeColor);
}

/** Email clients don't support CSS variables, so substitute their values. */
export function resolveCssVariablesForEmail(value: string, variables: Record<string, string>): string {
  return replaceCssFunctionCalls(value, "var", (name, fallback) => {
    const resolved = variables[name] ?? fallback;
    if (resolved === null || resolved === undefined) {
      throw new Error(`Can't use CSS variable ${name} in an email`);
    }
    return resolveCssVariablesForEmail(resolved, variables);
  });
}

export function generateEmailStylesheet({ stylesUsed, theme }: {
  stylesUsed: Set<StyleDefinition>;
  theme: ThemeType;
}): string {
  const usedStyleDefinitions = [...stylesUsed];
  const usedStylesByName = keyBy(usedStyleDefinitions.filter(s => !!s), s => s.name);
  const stylesheet = stylesToStylesheet(usedStylesByName, theme);
  return replaceLightDarkWithLightModeColor(resolveCssVariablesForEmail(stylesheet, getTailwindPaletteVariables(theme)));
}
