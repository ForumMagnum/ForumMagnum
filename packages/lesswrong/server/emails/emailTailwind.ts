import { compile } from "tailwindcss";
import postcss, { type AtRule, type Node, type Root } from "postcss";
import { colorToString, parseColor } from "@/themes/colorUtil";
import { getTailwindPaletteVariables, getTailwindThemeCss } from "@/themes/tailwindTheme";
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
 * class names with a variant or an arbitrary value do (`.md\:flex`). Only rules
 * that can't be inlined (like media queries) reach the email client, but those
 * are the rules this breaks, so emails use classnames with these replaced.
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
    rule.walkAtRules(nestedAtRule => {
      throw new Error(`Can't use ${rule.selector} in an email, because of its nested @${nestedAtRule.name}`);
    });
  });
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

async function generateTailwindCss(classNames: string[], theme: ThemeType): Promise<Root> {
  const compiler = await compile(`${getTailwindThemeCss(theme)}\n@tailwind utilities;`);
  const root = postcss.parse(compiler.build(classNames));
  root.walkRules(rule => {
    rule.selector = toEmailSafeSelector(rule.selector);
  });
  return root;
}

function getClassNamesWithRules(root: Root): Set<string> {
  const classNames = new Set<string>();
  root.walkRules(rule => {
    for (const [, className] of rule.selector.matchAll(/\.([\w-]+)/g)) {
      classNames.add(className);
    }
  });
  return classNames;
}

const decodeClassAttributeEntities = (classAttribute: string) => classAttribute
  .replaceAll("&lt;", "<")
  .replaceAll("&gt;", ">")
  .replaceAll("&quot;", '"')
  .replaceAll("&#x27;", "'")
  .replaceAll("&amp;", "&");

interface HtmlPiece {
  text: string
  isClassAttribute: boolean
}

/**
 * Split HTML into the values of its class attributes and everything in between.
 * Uses a tokenizer because other approaches would be wrong: matching the text
 * would also match code samples in a post's body, and reserializing with
 * cheerio would drop the <body> tag.
 */
function splitAtClassAttributes(html: string): HtmlPiece[] {
  const pieces: HtmlPiece[] = [];
  let attributeName = "";
  let isInClassAttribute = false;
  let text = "";

  for (const [tokenType, tokenText] of tokenizeHtml(html)) {
    if (tokenType === "attributeName") {
      attributeName = tokenText.toLowerCase();
    }
    if (tokenType === "attributeValueStart" && attributeName === "class") {
      pieces.push({ text: text + tokenText, isClassAttribute: false });
      text = "";
      isInClassAttribute = true;
    } else if (tokenType === "attributeValueEnd" && isInClassAttribute) {
      pieces.push({ text, isClassAttribute: true });
      text = tokenText;
      isInClassAttribute = false;
    } else {
      text += tokenText;
    }
  }

  return [...pieces, { text, isClassAttribute: false }];
}

const getClassNames = (classAttribute: string) =>
  classAttribute.split(/\s+/).filter(className => className.length > 0).map(decodeClassAttributeEntities);

function toEmailSafeClassAttribute(classAttribute: string, emailSafeClassNamesWithRules: Set<string>): string {
  return classAttribute.replace(/\S+/g, className => {
    const emailSafeClassName = toEmailSafeClassName(decodeClassAttributeEntities(className));
    return emailSafeClassNamesWithRules.has(emailSafeClassName) ? emailSafeClassName : className;
  });
}

const EMBEDDED_HTML_START = "<!--email-embedded-html-start-->";
const EMBEDDED_HTML_END = "<!--email-embedded-html-end-->";

/**
 * Mark HTML that an email component is inserting from somewhere else, like the
 * body of a post, as opposed to markup that the component wrote. Tailwind
 * classes are only looked for outside of this, so that nothing in a post can
 * affect, or break, the compiling of an email's styles.
 */
export const markEmbeddedHtml = (html: string) => `${EMBEDDED_HTML_START}${html}${EMBEDDED_HTML_END}`;

function splitAtEmbeddedHtml(markedHtml: string): HtmlPiece[] {
  const [beforeFirstEmbed, ...fromEachEmbedStart] = markedHtml.split(EMBEDDED_HTML_START);
  return [
    ...splitAtClassAttributes(beforeFirstEmbed),
    ...fromEachEmbedStart.flatMap(fromEmbedStart => {
      const [embeddedHtml, ...afterEmbed] = fromEmbedStart.split(EMBEDDED_HTML_END);
      return [
        { text: embeddedHtml, isClassAttribute: false },
        ...splitAtClassAttributes(afterEmbed.join("")),
      ];
    }),
  ];
}

/**
 * Generate styles for the Tailwind classes used in the HTML of an email's body.
 * Only Tailwind knows which class names are its own, so this passes it all of
 * the ones in our email components' markup. Unlike on the site, where only the
 * utilities that our components use exist, any utility that's valid gets its
 * styles, and one that can't be expressed in an email is an error.
 */
export async function compileEmailTailwind(markedBody: string, theme: ThemeType): Promise<{ body: string, css: string }> {
  const pieces = splitAtEmbeddedHtml(markedBody);
  const body = pieces.map(piece => piece.text).join("");
  const classAttributes = pieces.filter(piece => piece.isClassAttribute);
  const classNames = [...new Set(classAttributes.flatMap(piece => getClassNames(piece.text)))];
  if (classNames.length === 0) {
    return { body, css: "" };
  }

  const root = await generateTailwindCss(classNames, theme);
  const emailSafeClassNamesWithRules = getClassNamesWithRules(root);
  if (emailSafeClassNamesWithRules.size === 0) {
    return { body, css: "" };
  }

  const emailSafePieces = pieces.map(piece => piece.isClassAttribute
    ? toEmailSafeClassAttribute(piece.text, emailSafeClassNamesWithRules)
    : piece.text
  );
  return { body: emailSafePieces.join(""), css: lowerTailwindCssForEmail(root, getTailwindPaletteVariables(theme)) };
}
