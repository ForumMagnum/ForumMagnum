/**
 * Given something serializable (can be JSON.stringify'ed), serialize it into
 * a form that can be embedded into an HTML document. Escapes </script> tags
 * but does *not* wrap it in quotes or escape quotes.
 */
export const toEmbeddableJson = (serializable: unknown): string => {
  const json = JSON.stringify(serializable);
  return json.replace(/<\//g, "<\\/");
}

/**
 * When queries run with `runQuery` (which reduces to the `graphql` library),
 * the results are returned as objects without prototypes (presumably to
 * reduce risk of prototypal inheritance). However this isn't the case for
 * query results that passed through apollo-client, so we have downstream
 * code that does things that expect the prototypes to be there, eg calling
 * object.hasOwnProperty(), which doesn't work for no-prototype objects.
 * React also refuses to pass no-prototype objects from a server component to
 * a client component. Put all the prototypes back, by JSON stringifying and
 * then parsing.
 */
export function normalizeQueryResult<T>(result: T): T {
  return JSON.parse(JSON.stringify(result));
}
