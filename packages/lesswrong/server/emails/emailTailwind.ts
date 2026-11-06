import { compile } from "tailwindcss";
import postcss, { type AtRule, type Node, type Root } from "postcss";
import { colorToString, parseColor } from "@/themes/colorUtil";
import { getTailwindPaletteVariables, getTailwindThemeCss, isTailwindClassName, TAILWIND_CLASS_PREFIX } from "@/themes/tailwindTheme";
import { replaceCssFunctionCalls, replaceLightDarkWithLightModeColor } from "@/lib/styleHelpers";
import { tokenizeHtml } from "../utils/htmlUtil";

const BREAKPOINT_MAX_WIDTH_STEP = 0.05;

// Email clients have spotty support for logical properties, and our emails are
// always left-to-right. `text-decoration-line` is similarly newer than, and less
// well supported than, the shorthand.
const EMAIL_PROPERTY_REPLACEMENTS: Record<string, string[]> = {
  "padding-inline": ["padding-left", "padding-right"],
  "padding-block": ["padding-top", "padding-bottom"],
  "margin-inline": ["margin-left", "margin-right"],
  "margin-block": ["margin-top", "margin-bottom"],
  "margin-block-start": ["margin-top"],
  "margin-block-end": ["margin-bottom"],
  "text-decoration-line": ["text-decoration"],
};

/**
 * Gmail drops rules whose selectors contain escaped characters, which Tailwind
 * class names always do because of the prefix (`.tw\:flex`). Only rules that
 * can't be inlined (like media queries) reach the email client, but those are
 * the rules this breaks, so emails use classnames with these replaced.
 */
const toEmailSafeClassName = (className: string) => className.replace(/[^a-zA-Z0-9_-]/g, "-");
const toEmailSafeSelector = (selector: string) => selector.replace(/\\./g, "-");

/**
 * Juice doesn't support `:where` or `:is`, and silently discards rules that use
 * them. Tailwind wraps the whole selector of a few utilities (eg `space-y-*`) in
 * `:where`, for its effect on specificity, which is safe to give up here.
 */
function lowerSelector(selector: string): string {
  const unwrapped = selector.replace(/^:where\((.*)\)$/, "$1");
  if (/:(where|is)\(/.test(unwrapped)) {
    throw new Error(`Can't use selector ${selector} in an email`);
  }
  return unwrapped;
}

function resolveVariables(value: string, variables: Record<string, string>): string {
  return replaceCssFunctionCalls(value, "var", (name, fallback) => {
    const resolved = variables[name] ?? fallback;
    if (resolved === null || resolved === undefined) {
      throw new Error(`Can't use CSS variable ${name} in an email`);
    }
    return resolveVariables(resolved, variables);
  });
}

function applyCalcOperator(left: number, operator: string, right: number): number {
  switch (operator) {
    case "*": return left * right;
    case "/": return left / right;
    case "+": return left + right;
    default: return left - right;
  }
}

function evaluateCalcExpression(expression: string): string {
  const evaluated = lowerCalc(expression);
  const operation = /^(-?[\d.]+)([a-z%]*)\s+([-+*/])\s+(-?[\d.]+)([a-z%]*)$/.exec(evaluated);
  if (!operation) {
    throw new Error(`Can't use calc(${expression}) in an email`);
  }
  const [, left, leftUnit, operator, right, rightUnit] = operation;
  const isAdditive = operator === "+" || operator === "-";
  if (leftUnit && rightUnit && (leftUnit !== rightUnit || !isAdditive)) {
    throw new Error(`Can't use calc(${expression}) in an email`);
  }
  const result = applyCalcOperator(parseFloat(left), operator, parseFloat(right));
  return `${Number(result.toFixed(4))}${leftUnit || rightUnit}`;
}

function lowerCalc(value: string): string {
  return replaceCssFunctionCalls(value, "calc", evaluateCalcExpression);
}

function lowerColorMix(value: string): string {
  return replaceCssFunctionCalls(value, "color-mix", (_colorSpace, mixedColors) => {
    const match = /^(.*\S)\s+([\d.]+)%,\s*transparent$/.exec(mixedColors ?? "");
    const color = match && parseColor(match[1]);
    if (!match || !color) {
      throw new Error(`Can't use color-mix(${mixedColors}) in an email`);
    }
    const [red, green, blue, alpha] = color;
    return colorToString([red, green, blue, alpha * parseFloat(match[2]) / 100]);
  });
}

function lowerDeclarationValue(value: string, variables: Record<string, string>): string {
  const resolved = replaceLightDarkWithLightModeColor(resolveVariables(value, variables));
  return lowerColorMix(lowerCalc(resolved));
}

function lowerMediaQuery(params: string): string {
  return params
    .replace(/\(width >= ([\d.]+)px\)/g, "(min-width: $1px)")
    .replace(/\(width < ([\d.]+)px\)/g, (_match, width) => `(max-width: ${parseFloat(width) - BREAKPOINT_MAX_WIDTH_STEP}px)`);
}

function collectRegisteredPropertyInitialValues(root: Root): Record<string, string> {
  const initialValues: Record<string, string> = {};
  root.walkAtRules("property", property => {
    property.walkDecls("initial-value", declaration => {
      initialValues[property.params] = declaration.value;
    });
  });
  return initialValues;
}

/**
 * Opacity modifiers are emitted as a fully opaque color, overridden by the real
 * color inside of a nested @supports. We resolve the real color statically, so
 * we can keep only that.
 */
function hoistSupportsIntoParentRule(supports: AtRule) {
  const declarations = supports.nodes ?? [];
  supports.parent?.each(sibling => {
    const isOverridden = sibling.type === "decl" && declarations.some(node => node.type === "decl" && node.prop === sibling.prop);
    if (isOverridden) {
      sibling.remove();
    }
  });
  supports.replaceWith(declarations);
}

const isMediaAtRule = (node: Node|undefined): node is AtRule =>
  node?.type === "atrule" && "name" in node && node.name === "media";

/**
 * Stacked variants produce nested media queries. Besides email clients not
 * supporting those, the CSS parser in Juice gets confused by them and silently
 * loses all of the rules that come after.
 */
function flattenNestedMediaQuery(media: AtRule) {
  const parent = media.parent;
  if (!isMediaAtRule(parent)) {
    return;
  }
  media.params = `${parent.params} and ${media.params}`;
  const grandparent = parent.parent;
  if (!grandparent) {
    throw new Error("Nested media query has no containing stylesheet");
  }
  grandparent.insertAfter(parent, media);
  if (!parent.nodes?.length) {
    parent.remove();
  }
}

/**
 * Tailwind emits CSS for current browsers, relying on variables, `calc`,
 * `color-mix`, nesting, and range-syntax media queries. Almost no email client
 * supports those, so resolve them statically, into something that's both
 * usable by email clients and able to be inlined by Juice. Emails are always in
 * light mode, so this drops the `dark:` variant and takes the light-mode branch
 * of any `light-dark()`.
 */
function lowerTailwindCssForEmail(root: Root, paletteVariables: Record<string, string>): string {
  const variables = { ...paletteVariables, ...collectRegisteredPropertyInitialValues(root) };

  root.walkComments(comment => {
    comment.remove();
  });
  root.walkAtRules(/^(property|layer)$/, atRule => {
    atRule.remove();
  });
  root.walkAtRules("supports", hoistSupportsIntoParentRule);
  root.walkRules(rule => {
    if (rule.selector.startsWith(":root") || /\.theme-(dark|auto)\b/.test(rule.selector)) {
      const parent = rule.parent;
      rule.remove();
      if (parent?.type === "atrule" && !parent.nodes?.length) {
        parent.remove();
      }
    }
  });

  root.walkDecls(declaration => {
    if (declaration.prop.startsWith("--")) {
      declaration.remove();
      return;
    }
    const value = lowerDeclarationValue(declaration.value, variables);
    const replacementProperties = EMAIL_PROPERTY_REPLACEMENTS[declaration.prop] ?? [declaration.prop];
    declaration.replaceWith(replacementProperties.map(prop => declaration.clone({ prop, value })));
  });

  root.walkRules(rule => {
    rule.selector = lowerSelector(rule.selector);
  });
  root.walkAtRules("media", media => {
    media.params = lowerMediaQuery(media.params);
  });
  root.walkAtRules("media", flattenNestedMediaQuery);

  return root.toString();
}

async function generateTailwindCss(tailwindClassNames: string[], theme: ThemeType): Promise<Root> {
  const compiler = await compile(`${getTailwindThemeCss(theme)}\n@tailwind utilities;`);
  const root = postcss.parse(compiler.build(tailwindClassNames));
  root.walkRules(rule => {
    rule.selector = toEmailSafeSelector(rule.selector);
  });
  return root;
}

function findClassNamesWithoutRules(root: Root, tailwindClassNames: string[]): string[] {
  const generatedClassNames = new Set<string>();
  root.walkRules(rule => {
    for (const [, className] of rule.selector.matchAll(/\.([\w-]+)/g)) {
      generatedClassNames.add(className);
    }
  });
  return tailwindClassNames.filter(className => !generatedClassNames.has(toEmailSafeClassName(className)));
}

export async function findUnknownTailwindClassNames(tailwindClassNames: string[], theme: ThemeType): Promise<string[]> {
  return findClassNamesWithoutRules(await generateTailwindCss(tailwindClassNames, theme), tailwindClassNames);
}

const decodeClassAttributeEntities = (classAttribute: string) => classAttribute
  .replaceAll("&lt;", "<")
  .replaceAll("&gt;", ">")
  .replaceAll("&quot;", '"')
  .replaceAll("&#x27;", "'")
  .replaceAll("&amp;", "&");

/**
 * Find Tailwind classes in class attributes, and replace them with email-safe
 * classnames. Uses a tokenizer because other approaches would be wrong: matching
 * the text would also match code samples in a post's body, and reserializing
 * with cheerio would drop the <body> tag.
 */
function extractTailwindClasses(html: string): { html: string, tailwindClassNames: string[] } {
  const tailwindClassNames = new Set<string>();
  const output: string[] = [];
  let attributeName = "";
  let classAttribute: string|null = null;

  for (const [tokenType, tokenText] of tokenizeHtml(html)) {
    if (tokenType === "attributeName") {
      attributeName = tokenText.toLowerCase();
    }
    if (tokenType === "attributeValueStart" && attributeName === "class") {
      output.push(tokenText);
      classAttribute = "";
    } else if (tokenType === "attributeValueEnd" && classAttribute !== null) {
      const rewrittenClassNames = classAttribute.split(/\s+/).map(className => {
        const decodedClassName = decodeClassAttributeEntities(className);
        if (!isTailwindClassName(decodedClassName)) {
          return className;
        }
        tailwindClassNames.add(decodedClassName);
        return toEmailSafeClassName(decodedClassName);
      });
      output.push(rewrittenClassNames.join(" "), tokenText);
      classAttribute = null;
    } else if (classAttribute !== null) {
      classAttribute += tokenText;
    } else {
      output.push(tokenText);
    }
  }

  return { html: output.join(""), tailwindClassNames: [...tailwindClassNames] };
}

/**
 * Generate styles for any Tailwind classes used in the HTML of an email's body.
 * Since this only happens when an email gets rendered, an email using a class
 * that doesn't exist fails here rather than being silently unstyled. It's safe
 * to generate whatever classes are present, including arbitrary values, because
 * `sanitize` removes Tailwind classes from user content.
 */
export async function compileEmailTailwind(body: string, theme: ThemeType): Promise<{ body: string, css: string }> {
  if (!body.includes(TAILWIND_CLASS_PREFIX)) {
    return { body, css: "" };
  }

  const { html, tailwindClassNames } = extractTailwindClasses(body);
  if (tailwindClassNames.length === 0) {
    return { body, css: "" };
  }

  const root = await generateTailwindCss(tailwindClassNames, theme);
  const unknownClassNames = findClassNamesWithoutRules(root, tailwindClassNames);
  if (unknownClassNames.length > 0) {
    throw new Error(`Unknown Tailwind classes in email: ${unknownClassNames.join(", ")}`);
  }

  return { body: html, css: lowerTailwindCssForEmail(root, getTailwindPaletteVariables(theme)) };
}
