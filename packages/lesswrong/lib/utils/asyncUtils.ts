import type LRU from "lru-cache";
/// Like _.filter, but with an async filter function. Given an array and an async function, return
/// an array containing the subset of the original array for which the filter returns true, in the
/// same order. Filters will be run on array elements in parallel (to the extent async is parallel).
/// This function assumes that the array is not modified in the background, and that the filter
/// doesn't care about execution order.
export const asyncFilter = async <T>(list: Array<T>, filter: (x: T) => Promise<boolean>): Promise<Array<T>> => {
  const filterPromises: Array<Promise<boolean>> = list.map(filter);
  const filterMatches: Array<boolean> = await Promise.all(filterPromises);
  
  let result: Array<T> = [];
  for (let i=0; i<filterMatches.length; i++) {
    if (filterMatches[i])
      result.push(list[i]);
  }
  return result;
}

/// Like Array.forEach, but with an async function. Runs the function on elements
/// sequentially (no parallelism).
export const asyncForeachSequential = async <T>(list: Array<T>, fn: (x: T,i: number) => Promise<void>): Promise<void> => {
  let i=0;
  for (let x of list)
    await fn(x, i++);
}

/// Like Array.map, but with an async function. Runs the function on elements
/// sequentially (no parallelism).
export const asyncMapSequential = async <T, O>(list: Array<T>, fn: (x: T,i: number) => Promise<O>): Promise<O[]> => {
  let i=0;
  const results: O[] = [];
  for (let x of list) {
    const result = await fn(x, i++);
    results.push(result);
  }

  return results;
}

/// Like Array.forEach, but with an async function. Runs the function on elements in parallel.
export const asyncForeachParallel = async <T>(list: Array<T>, fn: (x: T, i: number) => Promise<void>): Promise<void> => {
  await Promise.all(list.map((x,i) => fn(x,i)));
}

export const promisify = (fn: Function) =>
  (...args: any[]) =>
    new Promise((resolve, reject) => {
      fn(...args, (err: any, data: any) => {
        if (err) {
          reject(err)
        } else {
          resolve(data)
        }
      })
    })

export async function sleep(duration: number): Promise<void> {
  return new Promise((resolve) => { setTimeout(resolve, duration); });
}

/**
 * Execute the functions in promiseGenerators, up to maxConcurrent at a time. Return an array of
 * the results of all the promises, in the order they were generated.
 */
export async function executePromiseQueue<T>(
  promiseGenerators: (() => Promise<T>)[],
  maxConcurrent: number
): Promise<T[]> {
  const inFlight = new Set<Promise<T>>();
  const results: Promise<T>[] = [];

  // Execute up to maxConcurrent queries at a time
  for (const promiseGenerator of promiseGenerators) {
    const promise = promiseGenerator();
    results.push(promise);
    inFlight.add(promise);
    const removeFromInFlight = () => { inFlight.delete(promise); };
    void promise.then(removeFromInFlight, removeFromInFlight);

    // If the queue is full, wait for one promise to finish
    if (inFlight.size >= maxConcurrent) {
      await Promise.race(inFlight);
    }
  }

  return Promise.all(results);
}

/**
 * Given a function that takes an array of values and returns a promise, execute the function on
 * chunks of the values, up to chunkSize at a time. Return a flattened array of all the results
 * in the order they were given. If func returns 1 result per value, then the result array will
 * be as if func was called on all the values at once.
 */
export async function executeChunkedQueue<T, V>(
  func: (chunk: V[]) => Promise<T[]>,
  values: V[],
  chunkSize = 200,
  maxConcurrent = 4
): Promise<T[]> {
  const chunks = [];
  for (let i = 0; i < values.length; i += chunkSize) {
    chunks.push(values.slice(i, i + chunkSize));
  }
  const promiseGenerators = chunks.map((chunk) => () => func(chunk));
  return (await executePromiseQueue(promiseGenerators, maxConcurrent)).flat();
}

type PromiseObject = { [key: string]: Promise<any> };
type UnwrapPromises<T extends PromiseObject> = {
  [K in keyof T]: T[K] extends Promise<infer U> ? U : T[K];
};

export async function namedPromiseAll<T extends PromiseObject>(
  obj: T
): Promise<UnwrapPromises<T>> {
  const keys = Object.keys(obj);
  const promises = Object.values(obj);
  
  const results = await Promise.all(promises);
  
  return Object.fromEntries(
    keys.map((key, index) => [key, results[index]])
  ) as UnwrapPromises<T>;
}

export function cachedPromise<T>(cache: LRU<string, Promise<T>>, key: string, compute: () => Promise<T>): Promise<T> {
  const cached = cache.get(key);
  if (cached) return cached;
  const result = compute();
  cache.set(key, result);
  void result.catch(() => cache.del(key));
  return result;
}

export interface RevalidatingEntry<T> {
  latest?: {value: T, fetchedAt: number};
  pending?: Promise<T>;
}

export interface RevalidationTimes {
  refreshAfterMs: number;
  maxAgeMs: number;
}

function revalidate<T>(cache: LRU<string, RevalidatingEntry<T>>, key: string, compute: () => Promise<T>): Promise<T> {
  return compute().then(
    value => {
      cache.set(key, {latest: {value, fetchedAt: Date.now()}});
      return value;
    },
    error => {
      const latest = cache.get(key)?.latest;
      if (latest) cache.set(key, {latest});
      else cache.del(key);
      throw error;
    },
  );
}

/**
 * Gives the cache a value fetched elsewhere, which it keeps if it is newer
 * than its own.
 */
export function offerRevalidated<T>(cache: LRU<string, RevalidatingEntry<T>>, key: string, latest: {value: T, fetchedAt: number}): void {
  const entry = cache.get(key) ?? {};
  if (latest.fetchedAt > (entry.latest?.fetchedAt ?? 0)) cache.set(key, {...entry, latest});
}

export const needsRevalidation = <T>(entry: RevalidatingEntry<T> | undefined, {refreshAfterMs}: RevalidationTimes): boolean =>
  !entry?.pending && (!entry?.latest || Date.now() - entry.latest.fetchedAt >= refreshAfterMs);

/**
 * Like cachedPromise, but a value older than refreshAfterMs is recomputed
 * while the old one is served (the recomputation handed to runInBackground),
 * and one older than maxAgeMs is waited for.
 */
export function revalidatingPromise<T>(
  cache: LRU<string, RevalidatingEntry<T>>,
  key: string,
  compute: () => Promise<T>,
  {refreshAfterMs, maxAgeMs}: RevalidationTimes,
  runInBackground: (promise: Promise<T>) => void,
): Promise<T> {
  const entry = cache.get(key) ?? {};
  const age = entry.latest ? Date.now() - entry.latest.fetchedAt : Infinity;
  if (entry.latest && age < refreshAfterMs) return Promise.resolve(entry.latest.value);
  const pending = entry.pending ?? revalidate(cache, key, compute);
  const servesStale = !!entry.latest && age < maxAgeMs;
  if (!entry.pending) {
    cache.set(key, {...entry, pending});
    if (servesStale) runInBackground(pending);
  }
  return servesStale && entry.latest ? Promise.resolve(entry.latest.value) : pending;
}
