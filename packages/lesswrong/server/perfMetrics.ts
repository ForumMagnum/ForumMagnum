import type { ForumTypeString } from "@/lib/instanceSettings";
import { forumTypeSetting } from "@/lib/forumTypeUtils";
import { v4 } from 'uuid';
import { AsyncLocalStorage } from 'async_hooks';
import LRU from 'lru-cache';

import { performanceMetricLoggingEnabled, performanceMetricLoggingSqlSampleRate } from '../lib/instanceSettings';
import { queuePerfMetric } from './perfMetricsQueue';
import { cyrb53Rand } from '@/lib/utils/cyrb53';

type IncompletePerfMetricProps = Pick<PerfMetric, 'op_type' | 'op_name' | 'parent_trace_id' | 'extra_data' | 'client_path' | 'gql_string' | 'sql_string' | 'ip' | 'user_agent' | 'user_id'>;

type Backend = "sql" | "vector" | "elastic" | "embedding";
export type BackendWork = Record<Backend, {calls: number, ms: number}>;

interface AsyncLocalStorageContext {
  forumType?: ForumTypeString;
  requestPerfMetric?: IncompletePerfMetric;
  inDbRepoMethod?: boolean;
  isSSRRequest?: boolean;
  backendWork?: BackendWork;
  signal?: AbortSignal;
}

export const asyncLocalStorage = new AsyncLocalStorage<AsyncLocalStorageContext>();

export async function measureBackend<T>(backend: Backend, run: (signal?: AbortSignal) => Promise<T>) {
  const store = asyncLocalStorage.getStore();
  store?.signal?.throwIfAborted();
  const work = store?.backendWork?.[backend];
  if (!work) return run(store?.signal);
  const started = Date.now();
  work.calls++;
  try {
    return await run(store.signal);
  } finally {
    work.ms += Date.now() - started;
  }
}

export function setAsyncStoreValue<T extends keyof AsyncLocalStorageContext>(key: T, value: AsyncLocalStorageContext[T] | ((previousValue: AsyncLocalStorageContext[T]) => AsyncLocalStorageContext[T])) {
  const store = asyncLocalStorage.getStore();
  if (store) {
    if (typeof value === 'function') {
      store[key] = value(store[key]);
    } else {
      store[key] = value;
    }
  }
};

/** Request operations inherit their forum; standalone jobs use the deployment forum. */
export function getForumTypeFromAsyncContext(): ForumTypeString {
  return asyncLocalStorage.getStore()?.forumType ?? forumTypeSetting.get();
}

export function generateTraceId() {
  return v4();
}

export function getParentTraceId() {
  const store = asyncLocalStorage.getStore();

  let parentTraceIdField;
  if (store) {
    parentTraceIdField = { parent_trace_id: store.requestPerfMetric?.trace_id }
  } else {
    parentTraceIdField = {};
  }

  return parentTraceIdField;
}

export function getIsSSRRequest() {
  const store = asyncLocalStorage.getStore();

  return !!store?.isSSRRequest;
}

export function openPerfMetric(props: IncompletePerfMetricProps, startedAtOverride?: Date): IncompletePerfMetric {
  return {
    ...props,
    started_at: startedAtOverride ?? new Date(),
    trace_id: v4(),
  };
}

export function closePerfMetric(openPerfMetric: IncompletePerfMetric, endedAtOverride?: Date) {
  const perfMetric = {
    ...openPerfMetric,
    ended_at: endedAtOverride ?? new Date()
  };

  queuePerfMetric(perfMetric, getForumTypeFromAsyncContext());
}

export function wrapWithPerfMetric<T extends () => AnyBecauseHard>(operation: T, perfMetricGenerator: () => IncompletePerfMetric): ReturnType<T> {
  if (!performanceMetricLoggingEnabled.get(getForumTypeFromAsyncContext())) {
    return operation();
  }

  const openedPerfMetric = perfMetricGenerator();
  const result = operation();
  if (result instanceof Promise) {
    return result.then((res) => {
      closePerfMetric(openedPerfMetric);
      return res;
    }) as ReturnType<T>;
  }

  closePerfMetric(openedPerfMetric);
  return result;
}

export function addStartRenderTimeToPerfMetric() {
  setAsyncStoreValue('requestPerfMetric', (incompletePerfMetric) => {
    if (!incompletePerfMetric) {
      // eslint-disable-next-line no-console
      console.log('Missing perf metric for the current request in the asyncLocalStorage context when trying to add start render time to it!');
      return;
    }
    
    return {
      ...incompletePerfMetric,
      render_started_at: new Date()
    };
  });
}

// Let's not recompute each trace ID's hash for every child operation we might want to sample
const SAMPLE_TRACE_CACHE = new LRU<string, boolean>({ max: 500 });

function sampleSqlQueryPerfMetric(parentTraceId: string) {
  const cachedShouldSample = SAMPLE_TRACE_CACHE.get(parentTraceId);
  if (typeof cachedShouldSample === 'boolean') return cachedShouldSample;

  const sampleRate = performanceMetricLoggingSqlSampleRate;
  const parentTraceHash = cyrb53Rand(parentTraceId);
  const shouldSample = sampleRate > parentTraceHash;

  SAMPLE_TRACE_CACHE.set(parentTraceId, shouldSample);

  return shouldSample;
}

export function recordSqlQueryPerfMetric(sqlString: string, startTime: number, endTime: number) {
  if (!performanceMetricLoggingEnabled.get(getForumTypeFromAsyncContext())) {
    return;
  }

  const store = asyncLocalStorage.getStore();

  const parentTraceId = store?.requestPerfMetric?.trace_id;
  // Don't sample anything that doesn't have a parent trace id
  // This will miss some stuff generated by e.g. cron jobs or server-sent events, but it's not worth the headache
  if (!parentTraceId || !sampleSqlQueryPerfMetric(parentTraceId)) {
    return;
  }

  // We're already recording repo methods in their entirety,
  // so it doesn't seem helpful to separately record the raw SQL queries that get executed by them
  if (!store?.inDbRepoMethod) {
    const partialMetric = openPerfMetric({
      op_type: 'sql_query',
      op_name: 'compiled', // TODO: what do we even record here?
      parent_trace_id: parentTraceId,
      sql_string: sqlString
    }, new Date(startTime));
  
    closePerfMetric(partialMetric, new Date(endTime));
  }
}

/**
 * We have a dedicated function to send off the perf metric for the top-level request
 * This is because we track it in the async local storage context,
 * and we want to be careful not to send it multiple times, or leave it accessible after it's been sent off
 */
export function closeRequestPerfMetric() {
  const store = asyncLocalStorage.getStore();
  if (!store) {
    // eslint-disable-next-line no-console
    console.log('Missing asyncLocalStorage context when trying to close the perf metric for the current request!');
    return;
  }

  if (!store.requestPerfMetric) {
    // eslint-disable-next-line no-console
    console.log('Missing perf metric for the current request in the asyncLocalStorage context when trying to close it!');
    return;
  }

  closePerfMetric(store.requestPerfMetric);
  setAsyncStoreValue('requestPerfMetric', undefined);
}
