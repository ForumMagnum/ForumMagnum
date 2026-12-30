import React, { useContext, createContext, useRef } from "react";
import { useServerInsertedHTML } from "next/navigation";
import { swapHtmlEscapes } from "./ssrInjectedGraphql";

type InjectedHTMLContextType = {
  pendingScripts: string[]
}
const InjectedHTMLContext = createContext<InjectedHTMLContextType|null>(null);
export const HTMLInjector = ({children}: {
  children: React.ReactNode
}) => {
  const contextRef = useRef<InjectedHTMLContextType>({
    pendingScripts: [],
  });

  useServerInsertedHTML(() => {
    const result = <>{contextRef.current.pendingScripts.map((script: string) => <script key={script} dangerouslySetInnerHTML={{ __html: script }}/>)}</>
    contextRef.current.pendingScripts.splice(0, contextRef.current.pendingScripts.length);
    return result;
  });

  return <InjectedHTMLContext.Provider value={contextRef.current}>
    {children}
  </InjectedHTMLContext.Provider>
};


export const useInjectHTML = (): ((html: string) => void) => {
  const context = useContext(InjectedHTMLContext);
  if (!context) {
    throw new Error("useInjectHTML called outside of InjectedHTMLContext");
  }
  return (html: string) => {
    context.pendingScripts.push(html);
  }
}

/**
 * Rewrite a JSON string literal as a template literal, if that's shorter. Quotes
 * and line breaks don't need to be escaped in those, but backticks and `${` do.
 */
function jsonStringToShortestLiteral(jsonString: string): string {
  const templateLiteralContents = jsonString.slice(1, -1).replace(/\\.|`|\$(?=\{)/g, (match) => {
    switch (match) {
      case '\\"': return '"';
      case '\\n': return '\n';
      case '`':   return '\\`';
      case '$':   return '\\$';
      default:    return match;
    }
  });
  return templateLiteralContents.length + 2 < jsonString.length
    ? `\`${templateLiteralContents}\``
    : jsonString;
}

/**
 * Convert a JSON string into a JS expression. HTML is written with the escapes
 * that React uses, which `__lwSsrGql.html` converts back (see swapHtmlEscapes).
 */
function jsonStringToExpression(jsonString: string): string {
  if (!/<[a-z]/i.test(jsonString)) {
    return jsonStringToShortestLiteral(jsonString);
  }
  const swappedJsonString = JSON.stringify(swapHtmlEscapes(JSON.parse(jsonString)));
  return swappedJsonString === jsonString
    ? jsonStringToShortestLiteral(jsonString)
    : `__lwSsrGql.html(${jsonStringToShortestLiteral(swappedJsonString)})`;
}

/**
 * A "<", except at the start of the tags that are most common in posts and
 * comments. Anything else has to be escaped, because it could be `</script>`, or
 * something that the server looks for in pages while they're being streamed:
 * Next looks for `</head>`, etc, and `findStatusCodeInStream` for the element that
 * has the page's status code and redirect.
 */
const unsafeTagStart = /<(?!\/?(?:a|b|blockquote|br|em|figcaption|figure|h[1-6]|i|img|li|mjx-[a-z]+|ol|p|span|strong|sub|sup|table|tbody|td|th|tr|u|ul)[\s/>])/g;

/**
 * Convert the JSON of a query result into a JS expression that can be put in an
 * inline script, after the one that defines `__lwSsrGql`. Query results have a
 * lot of HTML in them, most of which is also in the page as rendered on the
 * server. Escaping as little of it as possible makes it shorter, and makes it
 * compress better, because there are longer matches between the two.
 */
export function jsonToInlineScript(json: string): string {
  return json
    // Matches object keys too, which can't be template literals
    .replace(/"[^"\\]*(?:\\.[^"\\]*)*":?/g, (match) => match.endsWith(":") ? match : jsonStringToExpression(match))
    .replace(unsafeTagStart, "\\u003c")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}
