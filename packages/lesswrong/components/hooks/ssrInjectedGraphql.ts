import groupBy from "lodash/groupBy";
import type { JsonObject, JsonValue } from "@/lib/apollo/graphqlDeduplicatedObjectStore";

export interface SsrObjectTable {
  firstKey: string;
  first: JsonObject;
  fields: string[];
  rows: [string, ...JsonValue[]][];
}

function packObjectTable([[firstKey, first], ...rest]: [string, JsonObject][]): SsrObjectTable {
  const fields = Object.keys(first).filter(field => rest.some(([, obj]) => obj[field] !== first[field]));
  return {
    firstKey,
    first,
    fields,
    rows: rest.map(([key, obj]) => [key, ...fields.map(field => obj[field])]),
  };
}

export function packSsrObjectStoreDelta(delta: Record<string, JsonObject>): SsrObjectTable[] {
  const lastShapeByFieldCount = new Map<number, { fields: string[], signature: string }>();
  const groups = groupBy(Object.entries(delta), ([, obj]) => {
    const fields = Object.keys(obj);
    const previous = lastShapeByFieldCount.get(fields.length);
    if (previous && fields.every((field, i) => field === previous.fields[i])) {
      return previous.signature;
    }
    const signature = JSON.stringify(fields);
    lastShapeByFieldCount.set(fields.length, { fields, signature });
    return signature;
  });
  return Object.values(groups).map(packObjectTable);
}

const swappedHtmlEscapes: Record<string, string> = {
  "'": "&#x27;",
  "&#x27;": "'",
  '"': "&quot;",
  "&quot;": '"',
  "\u00a0": "&nbsp;",
  "&nbsp;": "\u00a0",
};

/**
 * Matches the escapes to swap in the text of some HTML. Also matches tags, and
 * elements whose text React doesn't escape, so that nothing in those is matched.
 */
const swappableHtmlEscapes = /<(style|script)\b[^]*?<\/\1>|<[^>]*>|&#x27;|&quot;|&nbsp;|['"\u00a0]/g;

/**
 * Swap how some characters are written in the text of HTML from the database,
 * between the way that it writes them and the way that React does when it
 * renders that HTML. Query results are embedded in pages that also have the same
 * HTML as rendered, and compress better the longer the matches between the two.
 *
 * Swapping twice returns the original string, whatever it contains. The loader
 * script does that in the browser, so the query results aren't changed.
 */
export function swapHtmlEscapes(html: string): string {
  return html.replace(swappableHtmlEscapes, (match) => swappedHtmlEscapes[match] ?? match);
}

export function getSsrInjectedGraphqlLoaderScript() {
  // This script sets up a small global API for SSR-injected GraphQL results.
  //
  // Why this exists:
  // - During streaming SSR + hydration, a component can render on the client
  //   before the <script> tag that injects its query result has been executed.
  // - We want hooks to be able to "wait for injection" during hydration, and
  //   we want injection to notify those waiters.
  //
  // - A component can also render on the client before its query result has
  //   even been sent: if a Suspense boundary is updated while the server is
  //   still streaming its content, React gives up on hydrating it and renders
  //   it from scratch. The server announces each query when it starts it
  //   (`expect`), so that hooks can tell a result is on its way and wait for
  //   it rather than fetching it a second time.
  //
  // Also:
  // - Dedupe-store deltas must be applied before query payloads that can
  //   reference them.
  return `(function(){
    if (window.__lwSsrGql) return;

    const subscribersByKey = new Map();
    const expectedKeys = new Set();
    const swappedHtmlEscapes = ${JSON.stringify(swappedHtmlEscapes)};
    function ensureInjectedStore() {
      return (window.__LW_SSR_GQL__ ??= {});
    }
    function ensureStoreMap() {
      return (window.__LW_SSR_GQL_STORE_MAP__ ??= new Map());
    }
    function notify(key) {
      const subs = subscribersByKey.get(key);
      if (!subs) return;
      for (const fn of Array.from(subs)) {
        fn();
      }
    }

    window.__lwSsrGql = {
      html(swapped) {
        return swapped.replace(${swappableHtmlEscapes}, (match) => swappedHtmlEscapes[match] ?? match);
      },
      get(key) {
        const store = window.__LW_SSR_GQL__;
        return store ? store[key] : undefined;
      },
      expect(key) {
        expectedKeys.add(key);
      },
      isExpected(key) {
        return expectedKeys.has(key);
      },
      subscribe(key, cb) {
        let subs = subscribersByKey.get(key);
        if (!subs) {
          subs = new Set();
          subscribersByKey.set(key, subs);
        }
        subs.add(cb);
        return function unsubscribe() {
          subs.delete(cb);
          if (subs.size === 0) subscribersByKey.delete(key);
        };
      },
      inject(key, payload, tables) {
        // Apply dedupe-store changes first.
        if (tables.length) {
          const m = ensureStoreMap();
          for (const {firstKey, first, fields, rows} of tables) {
            m.set(firstKey, first);
            for (const row of rows) {
              const obj = {...first};
              for (let i = 0; i < fields.length; i++) {
                obj[fields[i]] = row[i + 1];
              }
              m.set(row[0], obj);
            }
          }
        }
        ensureInjectedStore()[key] = payload;
        notify(key);
      },
    };
  })();`;
}

