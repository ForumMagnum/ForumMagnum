import { getForumTypeForRequest } from "@/server/utils/requestUtil";
import type { NextRequest } from "next/server";
import { GraphQLError, type GraphQLFormattedError, graphql, locatedError } from "graphql";
import { inspect } from "util";
import { formatError } from "apollo-errors";

import { getExecutableSchema } from "@/server/vulcan-lib/apollo-server/initGraphQL";
import { configureSentryScope, getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { asyncLocalStorage, closePerfMetric, openPerfMetric } from "@/server/perfMetrics";
import { captureException, getSentry, withIsolationScope } from "@/lib/sentryWrapper";
import { getClientIP } from "@/server/utils/getClientIP";
import { fmCrosspostBaseUrlSetting, performanceMetricLoggingEnabled } from "@/lib/instanceSettings";
import { crosspostOptionsHandler, setCorsHeaders } from "@/server/crossposting/cors";
import { createGraphqlDeduplicatedObjectStore, extractToObjectStoreAndSubstitute } from "@/lib/apollo/graphqlDeduplicatedObjectStore";
import { restoreRepeatedQuery, type BatchedGraphqlHttpRequestBody, type GraphqlHttpRequestBody } from "@/lib/apollo/repeatedQueries";
import { NOISY_GRAPHQL_ERROR_MESSAGES, captureGraphQLErrorInSentry, type InvalidGraphQLOperation } from "@/server/utils/graphqlErrorUtil";

function isCrossSiteRequest(request: NextRequest) {
  const forumType = getForumTypeForRequest(request);
  const fmCrosspostBaseUrl = fmCrosspostBaseUrlSetting.get(forumType);
  if (!fmCrosspostBaseUrl) {
    return false;
  }

  const requestOrigin = request.headers.get("origin");
  if (!requestOrigin) {
    return false;
  }

  try {
    const crossSiteHostname = new URL(fmCrosspostBaseUrl).hostname;
    const requestOriginHostname = new URL(requestOrigin).hostname;
    return requestOriginHostname === crossSiteHostname;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(
      "Error parsing fmCrosspostBaseUrl when determining if request is cross-site for setting CORS headers",
      error,
    );
    return false;
  }
}

function formatGraphQLError(err: unknown, invalidOperation: InvalidGraphQLOperation | undefined): GraphQLFormattedError {
  captureGraphQLErrorInSentry(err, invalidOperation);
  // Errors from inside graphql-js are GraphQLErrors, but exceptions from
  // elsewhere (eg while serializing a result) might not be
  const graphqlError = err instanceof GraphQLError ? err : locatedError(err, undefined);
  const formatted = graphqlError.toJSON();
  const { message, ...properties } = formatted;
  if (!NOISY_GRAPHQL_ERROR_MESSAGES.has(message)) {
    // eslint-disable-next-line no-console
    console.error(`[GraphQLError: ${message}]`, inspect(properties, { depth: null }), err);
  }

  // ApolloServer includes stack traces; mimic that shape for parity.
  const stack =
    graphqlError.originalError?.stack ??
    graphqlError.stack ??
    undefined;

  const withStack: GraphQLFormattedError = {
    ...formatted,
    extensions: {
      ...(formatted.extensions ?? {}),
      exception: {
        ...(typeof formatted.extensions?.exception === "object"
          ? (formatted.extensions.exception as Record<string, unknown>)
          : {}),
        stacktrace: stack ? stack.split("\n") : undefined,
      },
    },
  };

  // TODO: Replace sketchy apollo-errors package with something first-party
  // and that doesn't require a cast here
  return formatError(withStack) as unknown as GraphQLFormattedError;
}

async function executeGraphqlOperation({ op, context }: {
  op: GraphqlHttpRequestBody;
  context: ResolverContext;
}): Promise<any> {
  const schema = getExecutableSchema();
  const result = await graphql({
    schema,
    source: op.query,
    rootValue: {},
    contextValue: context,
    variableValues: op.variables ?? undefined,
    operationName: op.operationName ?? undefined,
  });

  if (result.errors?.length) {
    // If there's no data, the operation failed before execution started (eg a
    // syntax error, a query for fields that don't exist, or invalid variables)
    const invalidOperation = result.data === undefined ? op : undefined;
    return {
      ...result,
      errors: result.errors.map((err) => formatGraphQLError(err, invalidOperation)),
    };
  }

  return result;
}

function isJsonRequest(request: NextRequest): boolean {
  const mimeType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  return mimeType === "application/json";
}

async function graphqlStreamingHandler(request: NextRequest, { onComplete }: { onComplete?: (error?: unknown) => void } = {}) {
  const context = await getContextFromReqAndRes({ req: request, isSSR: false });
  const Sentry = getSentry();
  if (Sentry) {
    const isolationScope = Sentry.getIsolationScope();
    configureSentryScope(context, isolationScope);
  }

  // CSRF protection: browsers let any site send us a POST with a form content
  // type (including text/plain, which can contain valid JSON), but sending
  // application/json cross-site requires a CORS preflight.
  if (context.currentUser && !isJsonRequest(request)) {
    onComplete?.();
    return new Response("Logged-in requests must have Content-Type: application/json", { status: 415 });
  }

  const encoder = new TextEncoder();
  let cancelled = false;
  const objectStore = createGraphqlDeduplicatedObjectStore();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let nextIndex = 0;
      let inFlight = 0;
      let requestDone = false;
      let wroteOpenBracket = false;
      let wroteAnyItem = false;

      const enqueueLine = (obj: unknown) => {
        if (cancelled) return;
        // Serialize before writing anything, so that if serialization throws,
        // we haven't written a partial entry
        const json = JSON.stringify(obj);
        if (!wroteOpenBracket) {
          controller.enqueue(encoder.encode("[\n"));
          wroteOpenBracket = true;
        }
        if (wroteAnyItem) {
          controller.enqueue(encoder.encode(",\n"));
        }
        controller.enqueue(encoder.encode(json + "\n"));
        wroteAnyItem = true;
      };

      const maybeClose = () => {
        if (cancelled) return;
        if (requestDone && inFlight === 0) {
          if (!wroteOpenBracket) {
            controller.enqueue(encoder.encode("[\n"));
            wroteOpenBracket = true;
          }
          controller.enqueue(encoder.encode("]\n"));
          controller.close();
          onComplete?.();
        }
      };

      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      void (async () => {
        try {
          const batch: BatchedGraphqlHttpRequestBody[] = await request.json();
          for (const operation of batch) {
            if (cancelled) break;

            const index = nextIndex++;
            inFlight += 1;
            (async () => {
              try {
                const result = await executeGraphqlOperation({ op: restoreRepeatedQuery(operation, batch), context });
                const { substituted, delta } = extractToObjectStoreAndSubstitute(result, objectStore);
                enqueueLine(
                  Object.keys(delta).length
                    ? { index, result: substituted, storeDelta: delta }
                    : { index, result: substituted },
                );
              } catch(error) {
                enqueueLine({ index, result: { errors: [formatGraphQLError(error, undefined)] } });
              } finally {
                inFlight -= 1;
                maybeClose();
              }
            })();
          }
        } catch (error) {
          // eslint-disable-next-line no-console
          console.error(error);
          captureException(error);
        } finally {
          requestDone = true;
          maybeClose();
        }
      })();
    },
    cancel(reason) {
      cancelled = true;
      onComplete?.(reason);
    },
  });

  return new Response(stream, {
    // Status code doesn't matter; errors are in the response body.
    status: 200,
    headers: {
      // None: Next.js compression uses a whitelist of compressible MIME types;
      // we need to be careful with the content-type response header or we'll
      // get uncnompressed responses
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

async function sharedHandler(request: NextRequest) {
  const forumType = getForumTypeForRequest(request);
  if (!performanceMetricLoggingEnabled.get(forumType)) {
    const res = await asyncLocalStorage.run({ forumType }, () => graphqlStreamingHandler(request));

    if (isCrossSiteRequest(request)) {
      setCorsHeaders(res, forumType);
    }
    return res;
  }

  const perfMetric = openPerfMetric({
    op_type: "request",
    op_name: request.url,
    client_path: request.headers.get("request-origin-path") ?? undefined,
    ip: getClientIP(request.headers),
    user_agent: request.headers.get("user-agent") ?? undefined,
  });

  return asyncLocalStorage.run({ requestPerfMetric: perfMetric, forumType }, async () => {
    let res: Response;
    try {
      res = await graphqlStreamingHandler(request, {
        onComplete: () => {
          const Sentry = getSentry();
          const userId = Sentry?.getIsolationScope().getUser()?.id;
          if (userId) {
            perfMetric.user_id = userId.toString();
          }
          closePerfMetric(perfMetric);
        },
      });
    } catch (error) {
      captureException(error);
      throw error;
    }

    if (isCrossSiteRequest(request)) {
      setCorsHeaders(res, forumType);
    }

    return res;
  });
}

// GraphQL requests can be GET or POST. By convention, GET requests are for
// batches containing only read-queries and POST requests are for requests
// containing mutations, but this is only a convention and not enforced.
//
// OPTIONS requests are for preflighting cross-site requests for
// crossposting-related purposes.
export function GET(request: NextRequest) {
  return withIsolationScope(() => sharedHandler(request));
}

export async function POST(request: NextRequest) {
  return withIsolationScope(() => sharedHandler(request));
}

export function OPTIONS(request: NextRequest) {
  return crosspostOptionsHandler(request);
}

