import pgp, { IDatabase } from "pg-promise";
import { AsyncLocalStorage } from "async_hooks";
import Query from "@/server/sql/Query";
import { isAnyTest, isDevelopment } from "../lib/executionEnvironment";
import omit from "lodash/omit";
import { logAllQueries, logQueryArguments, measureSqlBytesDownloaded } from "@/server/sql/sqlClient";
import { getIsSSRRequest, getParentTraceId, recordSqlQueryPerfMetric } from "./perfMetrics";
import { backgroundTask } from "./utils/backgroundTask";

let sqlBytesDownloaded = 0;

// Setting this to -1 disables slow query logging
const SLOW_QUERY_REPORT_CUTOFF_MS = parseInt(process.env.SLOW_QUERY_REPORT_CUTOFF_MS ?? '') >= -1
  ? parseInt(process.env.SLOW_QUERY_REPORT_CUTOFF_MS ?? '')
  : isDevelopment ? 3000 : 2000;

let vectorTypeOidPromise: Promise<number | null> | null = null;

const getVectorTypeOid = async (client: SqlClient): Promise<number | null> => {
  const result = await client.any<{oid: number}>(
    "SELECT oid FROM pg_type WHERE typname = 'vector'",
  );
  if (result.length < 1) {
    // eslint-disable-next-line no-console
    console.warn("vector type not found in the database");
    return null;
  }
  return result[0].oid;
}

declare global {
  var pgPromiseLib: ReturnType<typeof createPgPromiseLib>|undefined
}
const createPgPromiseLib = () => pgp({
  noWarnings: isAnyTest,
  error: (err, ctx) => {
    // If it's a syntax error, print the bad query for debugging
    if (typeof err.code === "string" && err.code.startsWith("42")) {
      // eslint-disable-next-line no-console
      console.error("SQL syntax error:", err.message, ctx.query);
    }
  },
  // Uncomment to log executed queries for debugging, etc.
  // query: (context: IEventContext) => {
    // console.log("SQL:", context.query);
  // },
});

export const getPgPromiseLib = () => {
  if (!globalThis.pgPromiseLib) {
    const pgpInstance = createPgPromiseLib();
    globalThis.pgPromiseLib = pgpInstance;
  }
  return globalThis.pgPromiseLib;
}

export const concat = (queries: Query<any>[]): string => {
  const compiled = queries.map((query) => {
    const {sql, args} = query.compile();
    return {query: sql, values: args};
  });
  return getPgPromiseLib().helpers.concat(compiled);
}

/**
 * The postgres default for max_connections is 100 - you can view the current setting
 * with `show max_connections`. When increasing max_connections, you also need to increase
 * shared_buffers and kernel.shmmax. Typical values are anything up to ~1/4 of the system
 * memory for shared_buffers, and slightly more than this for kernel.shmmax.
 *
 * max_connections and shared_buffers are located in /var/lib/pgsql/{version_number}/data/postgresql.conf
 * kernel.shmmax is in /etc/sysctl.conf
 *
 * AWS RDS automatically sets sensible defaults based on the instance size.
 *
 * Make sure you take into account that this is per server instance (so 4 instances of 25
 * connections will hit a limit of 100), and you probably want to leave a couple free
 * for connecting extenal clients for debugging/testing/migrations/etc.
 */
const MAX_CONNECTIONS = parseInt(process.env.PG_MAX_CONNECTIONS ?? "25");

const queryMethods = [
  "none",
  "one",
  "oneOrNone",
  "many",
  "manyOrNone",
  "any",
  "multi",
] as const;

type SqlDescription = string | (() => string);

declare global {
  /**
   * By default most args are passed in as an array of values,
   * but you can also pass in named args as a record with field names corresponding to the named parameters in the query.
   * Those should use the $() syntax - e.g. `$(postId)`
   */
  type SqlQueryArg = Json | Date | undefined;
  type SqlQueryArgs = SqlQueryArg[] | Record<string, SqlQueryArg>;

  type RawSqlClient = IDatabase<{}>;
  type SqlClient = Omit<RawSqlClient, typeof queryMethods[number]> & {
    // We can't use `T extends DbObject` here because DbObject isn't available to the
    // migration bootstrapping code - `any` will do for now
    concat: (queries: Query<any>[]) => string;
    isTestingClient: boolean;

    // We augment all the normal query functions with logging for slow queries
    none: (
      query: string,
      values?: SqlQueryArgs,
      describe?: SqlDescription,
      quiet?: boolean,
    ) => Promise<null>;
    one: <T = any>(
      query: string,
      values?: SqlQueryArgs,
      describe?: SqlDescription,
      quiet?: boolean,
    ) => Promise<T>;
    oneOrNone: <T = any>(
      query: string,
      values?: SqlQueryArgs,
      describe?: SqlDescription,
      quiet?: boolean,
    ) => Promise<T | null>;
    many: <T = any>(
      query: string,
      values?: SqlQueryArgs,
      describe?: SqlDescription,
      quiet?: boolean,
    ) => Promise<T[]>;
    manyOrNone: <T = any>(
      query: string,
      values?: SqlQueryArgs,
      describe?: SqlDescription,
      quiet?: boolean,
    ) => Promise<T[]>;
    any: <T = any>(
      query: string,
      values?: SqlQueryArgs,
      describe?: SqlDescription,
      quiet?: boolean,
    ) => Promise<T[]>;
    multi: <T = any>(
      query: string,
      values?: SqlQueryArgs,
      describe?: SqlDescription,
      quiet?: boolean,
    ) => Promise<T[][]>;
  };
}

let queriesExecuted = 0;

const logIfSlow = async <T>(
  execute: () => Promise<T>,
  describe: SqlDescription,
  originalQuery: string,
  quiet?: boolean,
) => {
  const getDescription = (truncateLength?: number): string => {
    const describeString = typeof describe === "string" ? describe : describe();
    // Truncate this at a pretty high limit, just to avoid logging things like
    // entire rendered pages
    return describeString.slice(0, truncateLength ?? 10_000)
  }

  const isSSRRequest = getIsSSRRequest();

  const queryID = ++queriesExecuted;
  if (logAllQueries) {
    // eslint-disable-next-line no-console
    console.log(`Running Postgres query #${queryID}: ${getDescription()}`);
    
    if (process.env.QUERY_STACK_TRACES === 'true') {
      // eslint-disable-next-line no-console
      console.log(new Error().stack);
    }
  }

  const startTime = new Date().getTime();
  const result = await execute();
  const endTime = new Date().getTime();

  recordSqlQueryPerfMetric(originalQuery, startTime, endTime);

  const milliseconds = endTime - startTime;
  if (measureSqlBytesDownloaded || logAllQueries) {
    sqlBytesDownloaded += JSON.stringify(result).length;
  }
  if (logAllQueries) {
    // eslint-disable-next-line no-console
    console.log(`Finished query #${queryID}, ${getParentTraceId().parent_trace_id} (${milliseconds} ms, ${Date.now()}) (${JSON.stringify(result).length}b)`);
  } else if (SLOW_QUERY_REPORT_CUTOFF_MS >= 0 && milliseconds > SLOW_QUERY_REPORT_CUTOFF_MS && !quiet && !isAnyTest) {
    const description = isDevelopment ? getDescription(50) : getDescription(10_000);
    const message = `Slow Postgres query detected (${milliseconds} ms): ${description}`;
    // eslint-disable-next-line no-console
    console.warn(message);

    // If we get source-mapping working with console.trace then we can consider re-enabling this,
    // but otherwise there's no point and it makes the error logs much noisier.
    // isDevelopment ? console.error(message) : console.trace(message);
  }

  return result;
}

interface TransactionScope {
  /** Null once the transaction has been committed or rolled back. */
  transaction: pgp.ITask<unknown> | null;
}

const transactionScopes = new AsyncLocalStorage<TransactionScope>();

async function runInTransactionScope<T>(transaction: pgp.ITask<unknown>, fn: () => Promise<T>): Promise<T> {
  const scope: TransactionScope = { transaction };
  try {
    return await transactionScopes.run(scope, fn);
  } finally {
    // A background task started inside `fn` keeps this scope after the
    // transaction has ended, when its connection can't be queried any more.
    scope.transaction = null;
  }
}

/**
 * Runs `fn` inside a database transaction, which is rolled back if `fn`
 * throws. Queries that `fn` makes through collections, repos and
 * `getSqlClient()` are part of the transaction, without being passed a client.
 * A call made inside another one is a savepoint of the outer transaction.
 *
 * Start background tasks and call other services after this returns, rather
 * than inside `fn`: they aren't undone by a rollback.
 */
export const runInTransaction = <T>(fn: () => Promise<T>): Promise<T> => {
  const outerTransaction = transactionScopes.getStore()?.transaction;
  return outerTransaction
    ? outerTransaction.tx((savepoint) => runInTransactionScope(savepoint, fn))
    : createSqlConnection().tx((transaction) => runInTransactionScope(transaction, fn));
}

const statementTimeouts = new AsyncLocalStorage<number>();

/**
 * Runs `fn` with Postgres cancelling any query it makes that takes longer than
 * `timeoutMs`. The setting is sent in the same message as each query, which
 * Postgres runs as one transaction, so it costs no round trip and doesn't
 * outlast the query.
 */
export const runWithStatementTimeout = <T>(timeoutMs: number, fn: () => Promise<T>): Promise<T> => {
  return statementTimeouts.run(timeoutMs, fn);
}

function withStatementTimeout(query: string) {
  const timeoutMs = statementTimeouts.getStore();
  return timeoutMs === undefined ? query : `SET LOCAL statement_timeout = ${timeoutMs}; ${query}`;
}

type QueryMethod<T> = (query: string, values?: SqlQueryArgs) => Promise<T>;

const wrapQueryMethod = <T>(
  db: pgp.IBaseProtocol<unknown>,
  getQueryMethod: (target: pgp.IBaseProtocol<unknown>) => QueryMethod<T>,
) => {
  return (
    query: string,
    values?: SqlQueryArgs,
    describe?: SqlDescription,
    quiet?: boolean,
  ): Promise<T> => {
    const description = describe
      ?? (logQueryArguments
        ? `${query}: ${JSON.stringify(values)}`
        : query
      )
    return logIfSlow(
      () => {
        const target = transactionScopes.getStore()?.transaction ?? db;
        return getQueryMethod(target).call(target, withStatementTimeout(query), values);
      },
      description,
      query,
      quiet,
    );
  }
}

function getWrappedClient(
  url?: string,
  isTestingClient = false,
): SqlClient {
  const pgpInstance = getPgPromiseLib();
  const db = pgpInstance({
    connectionString: url,
    max: MAX_CONNECTIONS,
    // Trying a relatively shorter idle timeout to see if it reduces the connection starvation we see during deploys on Vercel
    idleTimeoutMillis: 5_000,
  });

  const client: SqlClient = {
    ...omit(db, queryMethods) as AnyBecauseHard,
    none: wrapQueryMethod(db, (target) => target.none),
    one: wrapQueryMethod(db, (target) => target.one),
    oneOrNone: wrapQueryMethod(db, (target) => target.oneOrNone),
    many: wrapQueryMethod(db, (target) => target.many),
    manyOrNone: wrapQueryMethod(db, (target) => target.manyOrNone),
    any: wrapQueryMethod(db, (target) => target.any),
    multi: wrapQueryMethod(db, (target) => target.multi),
    $pool: db.$pool, // $pool is accessed with magic and isn't copied by spreading
    concat,
    isTestingClient,
  };

  backgroundTask((async () => {
    // This is technically a race condition, in that if the first query relies
    // on the vector type parser, and the result of that query comes back before
    // this initialization finishes, then that query may get an unparsed result.
    // This is unlikely to happen in practice because it only affects the first
    // query in the whole connection pool, which while ~always be a login-token
    // query not something involving the vector extension.
    if (!vectorTypeOidPromise) {
      vectorTypeOidPromise = getVectorTypeOid(client);
    }
    const oid = await vectorTypeOidPromise;
    if (!(typeof oid === "number")) {
      return;
    }
    pgpInstance.pg.types.setTypeParser(oid, "text", (value: string) => {
      return value.substring(1, value.length - 1).split(",").map((v) => parseFloat(v));
    });
  })());

  return client;
}

type SqlClientMap = Record<string, SqlClient>;

declare global {
  var pgClients: SqlClientMap;
}
const getPgClients = (): SqlClientMap => {
  if (!globalThis.pgClients) {
    globalThis.pgClients = {
      ...(process.env.PG_URL ? {
        [process.env.PG_URL]: getWrappedClient(process.env.PG_URL, false),
      } : {}),
      ...(process.env.PG_READ_URL ? {
        [process.env.PG_READ_URL]: getWrappedClient(process.env.PG_READ_URL, false),
      } : {}),
      ...(process.env.PG_NO_TRANSACTION_URL ? {
        [process.env.PG_NO_TRANSACTION_URL]: getWrappedClient(process.env.PG_NO_TRANSACTION_URL, false),
      } : {}),
    };
  }
  return globalThis.pgClients;
}

export const createSqlConnection = (
  url?: string,
  isTestingClient = false,
): SqlClient => {
  // If we get an empty string, explicitly fall back to PG_URL
  url = url || process.env.PG_URL;
  if (url === undefined) {
    throw new Error("PG_URL not configured");
  }

  const pgClients = getPgClients();
  const existingClient = pgClients[url];
  if (existingClient) {
    return existingClient;
  }

  const client = getWrappedClient(url, isTestingClient);

  pgClients[url] = client;

  return client;
}

export const getSqlBytesDownloaded = (): number => {
  return sqlBytesDownloaded;
}
