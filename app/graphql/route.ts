import { getExecutableSchema } from '../../packages/lesswrong/server/vulcan-lib/apollo-server/initGraphQL';
import { startServerAndCreateNextHandler } from '@as-integrations/next';
import { ApolloServer, ApolloServerPlugin, GraphQLRequestContext, GraphQLRequestListener } from '@apollo/server';
import { configureSentryScope, getContextFromReqAndRes } from '../../packages/lesswrong/server/vulcan-lib/apollo-server/context';
import { NextRequest } from 'next/server';
import { asyncLocalStorage, closePerfMetric, closeRequestPerfMetric, openPerfMetric, setAsyncStoreValue } from '@/server/perfMetrics';
import { captureException, getSentry, withIsolationScope } from '@/lib/sentryWrapper';
import { getClientIP } from '@/server/utils/getClientIP';
import { fmCrosspostBaseUrlSetting, performanceMetricLoggingEnabled } from '@/lib/instanceSettings';
import { GraphQLError, GraphQLFormattedError } from 'graphql';
import { inspect } from 'util';
import { formatError } from 'apollo-errors';
import { crosspostOptionsHandler, setCorsHeaders, setSandboxedIframeCorsHeaders } from "@/server/crossposting/cors";
import { NOISY_GRAPHQL_ERROR_MESSAGES, captureGraphQLErrorInSentry, type InvalidGraphQLOperation } from '@/server/utils/graphqlErrorUtil';
import { getForumTypeForRequest } from '@/server/utils/requestUtil';

// The research conversation mutations (`fireResearchConversation` /
// `continueResearchConversation`) provision or resume a persistent sandbox
// synchronously before returning, which can take ~5–30s. Raise the route's
// serverless duration ceiling above Vercel's 60s default so those mutations
// are not cut off mid-provision.
export const maxDuration = 120;

// Errors from operations that failed before execution started (eg because they
// failed to parse or validate), mapped to the operation they came from, so that
// formatError (which doesn't get the request) can include the query when it
// sends them to Sentry
const invalidOperationsByError = new WeakMap<GraphQLError, InvalidGraphQLOperation>();

class ApolloServerLogging implements ApolloServerPlugin<ResolverContext> {
  async requestDidStart({ request, contextValue: context }: GraphQLRequestContext<ResolverContext>): Promise<GraphQLRequestListener<ResolverContext>> {
    const { operationName = 'unknownGqlOperation', query, variables } = request;

    //remove sensitive data from variables such as password
    let filteredVariables = variables;
    if (variables) {
      filteredVariables =  Object.keys(variables).reduce((acc, key) => {
        return (key === 'password') ?  acc : { ...acc, [key]: variables[key] };
      }, {});
    }

    let startedRequestMetric: IncompletePerfMetric;
    if (performanceMetricLoggingEnabled.get(context)) {
      startedRequestMetric = openPerfMetric({
        op_type: 'query',
        op_name: operationName,
        parent_trace_id: context.perfMetric?.trace_id,
        extra_data: filteredVariables,
        gql_string: query
      });  
    }
    
    return {
      async didEncounterErrors(requestContext) {
        // If no operation was resolved, the request failed before execution
        // started (eg a syntax error, or a query for fields that don't exist).
        // This is called before formatError is called on the same errors.
        if (!requestContext.operation) {
          const { query, operationName } = requestContext.request;
          for (const error of requestContext.errors) {
            invalidOperationsByError.set(error, { query, operationName });
          }
        }
      },
      async willSendResponse() { // hook for transaction finished
        if (performanceMetricLoggingEnabled.get(context)) {
          closePerfMetric(startedRequestMetric);
        }
      }
    };
  }
}

const server = new ApolloServer<ResolverContext>({
  schema: getExecutableSchema(),
  introspection: true,
  allowBatchedHttpRequests: true,
  csrfPrevention: false,
  includeStacktraceInErrorResponses: true,
  plugins: [new ApolloServerLogging()],
  formatError: (formattedError, error): GraphQLFormattedError => {
    const invalidOperation = error instanceof GraphQLError ? invalidOperationsByError.get(error) : undefined;
    captureGraphQLErrorInSentry(error, invalidOperation);
    const {message, ...properties} = formattedError;
    if (!NOISY_GRAPHQL_ERROR_MESSAGES.has(message)) {
      // eslint-disable-next-line no-console
      console.error(`[GraphQLError: ${message}]`, inspect(properties, {depth: null}), error);
    }

    // TODO: Replace sketchy apollo-errors package with something first-party
    // and that doesn't require a cast here
    return formatError(formattedError) as any;
  },
});

const handler = startServerAndCreateNextHandler<NextRequest, ResolverContext>(server, {
  context: async (req) => {
    const context = await getContextFromReqAndRes({ req, isSSR: false });
    const Sentry = getSentry();
    if (!Sentry) {
      return context;
    }
    
    const isolationScope = Sentry.getIsolationScope();
    configureSentryScope(context, isolationScope);
    return context;
  }
});

function isSandboxedIframeRequest(request: NextRequest) {
  return request.headers.get('origin') === 'null';
}

function isCrossSiteRequest(request: NextRequest) {
  const fmCrosspostBaseUrl = fmCrosspostBaseUrlSetting.get(getForumTypeForRequest(request));
  if (!fmCrosspostBaseUrl) {
    return false;
  }

  const requestOrigin = request.headers.get('origin');
  if (!requestOrigin) {
    return false;
  }

  try {
    const crossSiteHostname = new URL(fmCrosspostBaseUrl).hostname;
    const requestOriginHostname = new URL(requestOrigin).hostname;
    return requestOriginHostname === crossSiteHostname;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Error parsing fmCrosspostBaseUrl when determining if request is cross-site for setting CORS headers", error);
    return false;
  }
}

async function sharedHandler(request: NextRequest) {
  const forumType = getForumTypeForRequest(request);
  if (!performanceMetricLoggingEnabled.get(forumType)) {
    const res = await asyncLocalStorage.run({ forumType }, () => handler(request));

    if (isSandboxedIframeRequest(request)) {
      setSandboxedIframeCorsHeaders(res);
    } else if (isCrossSiteRequest(request)) {
      setCorsHeaders(res, forumType);
    }
    return res;
  }
  
  const perfMetric = openPerfMetric({
    op_type: 'request',
    op_name: request.url,
    client_path: request.headers.get('request-origin-path') ?? undefined,
    ip: getClientIP(request.headers),
    user_agent: request.headers.get('user-agent') ?? undefined,
  });

  return asyncLocalStorage.run({ requestPerfMetric: perfMetric, forumType }, async () => {
    let res;
    try {
      res = await handler(request);
    } catch (error) {
      captureException(error);
      throw error;
    } finally {
      setAsyncStoreValue('requestPerfMetric', (incompletePerfMetric) => {
        if (!incompletePerfMetric) {
          return;
        }
  
        const Sentry = getSentry();
        if (!Sentry) {
          return incompletePerfMetric;
        }

        const isolationScope = Sentry.getIsolationScope();
  
        const userId = isolationScope.getUser()?.id;
  
        return {
          ...incompletePerfMetric,
          user_id: userId?.toString(),
        };
      });
  
      closeRequestPerfMetric();  
    }

    if (isSandboxedIframeRequest(request)) {
      setSandboxedIframeCorsHeaders(res);
    } else if (isCrossSiteRequest(request)) {
      setCorsHeaders(res, forumType);
    }

    return res;
  });
}

/**
 * Apollo answers GET requests that prefer HTML with its landing page, even if
 * there's a query in the URL. We run the query instead, but logged out: a link
 * on another site sends our login cookie, so running it as the user would allow
 * CSRF and timing attacks.
 */
function runQueryInsteadOfLandingPage(request: NextRequest): NextRequest {
  const acceptsHtml = request.headers.get("accept")?.toLowerCase().includes("text/html");
  if (!acceptsHtml || !request.nextUrl.searchParams.has("query")) {
    return request;
  }
  const headers = new Headers(request.headers);
  headers.set("accept", "application/json");
  headers.delete("cookie");
  return new NextRequest(request.url, { headers });
}

export function GET(request: NextRequest) {
  return withIsolationScope(() => sharedHandler(runQueryInsteadOfLandingPage(request)));
}

export async function POST(request: NextRequest) {
  return withIsolationScope(() => sharedHandler(request));
}

export function OPTIONS(req: NextRequest) {
  if (isSandboxedIframeRequest(req)) {
    const res = new Response(null, { status: 204 });
    setSandboxedIframeCorsHeaders(res);
    return res;
  }
  return crosspostOptionsHandler(req);
}
