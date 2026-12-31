import type { StyleDefinition } from "@/server/styleGeneration";
import { create as jssCreate, SheetsRegistry } from "jss";
import jssCamelCase from "jss-plugin-camel-case";
import jssDefaultUnit from "jss-plugin-default-unit";
import jssGlobal from "jss-plugin-global";
import jssNested from "jss-plugin-nested";
import jssPropsSort from "jss-plugin-props-sort";
import jssVendorPrefixer from "jss-plugin-vendor-prefixer";

// This `any` should actually be `CSSProperties` from either MUI or JSS but this
// currently causes an avalanche of type errors, I think due to the fact that
// we're stuck on a precambrian version of MUI. Upgrading would probably fix this.
export type JssStyles<ClassKey extends string = string> = Record<ClassKey, AnyBecauseHard>;

export type JssStylesCallback<ClassKey extends string = string> = (theme: ThemeType) => JssStyles<ClassKey>;

export function getClassName<T extends StyleDefinition = never>(
  stylesName: T["name"],
  className: keyof NonNullable<T["nameProxy"]> & string,
): string {
  return `${stylesName}-${className}`;
}

/**
 * Styles with a negative priority are base styles, like the ones for post
 * bodies and Material-UI components, which are meant to be overridden. They go
 * before Tailwind's stylesheet, and all other JSS styles go after it.
 */
export const isBaseStylePriority = (priority: number) => priority < 0;

export function getJss() {
  return jssCreate({
    plugins: [
      jssGlobal(),
      jssNested(),
      jssCamelCase(),
      jssDefaultUnit(),
      jssVendorPrefixer(),
      jssPropsSort(),
    ],
  });
}

export function createAndInsertStyleNode(theme: ThemeType, styleDefinition: StyleDefinition): HTMLStyleElement {
  return window._insertStyleNode(
    styleDefinition.name,
    styleDefinition.options?.stylePriority ?? 0,
    styleNodeToString(theme, styleDefinition),
  );
}

export function styleNodeToString(theme: ThemeType, styleDefinition: StyleDefinition): string {
  const sheets = new SheetsRegistry()
  
  const jss = getJss();
  const sheet = jss.createStyleSheet(
    styleDefinition.styles(theme), {
      generateId: (rule,sheet) => {
        if (rule.type === 'keyframes') {
          return (rule as AnyBecauseHard).name;
        }
        return `${styleDefinition.name}-${rule.key}`
      },
    }
  );
  sheets.add(sheet);
  // Without line breaks and indentation: this CSS is embedded in every page's
  // HTML, where the whitespace was about 12% of its size.
  return sheets.toString({ format: false });
}
