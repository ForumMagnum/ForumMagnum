import 'regenerator-runtime/runtime';
import { filterConsoleLogSpam, removeNodeLocalStorageGlobal } from '../lib/consoleFilters';
import { AbortSignal } from "node-abort-controller";

function ensurePgUrlIsTemporaryTestServer(): void {
  if (!process.env.PG_URL?.includes("@127.0.0.1:")) {
    throw new Error("Refusing to run integration tests: PG_URL isn't the temporary local database that globalSetup starts");
  }
}

// Fix for Reference error AbortSignal in `lru-cache`
// See https://github.com/isaacs/node-lru-cache/issues/239
global.AbortSignal = AbortSignal as AnyBecauseHard;

process.env.BROWSERSLIST_IGNORE_OLD_DATA = "1";
// Has @vercel/functions use its in-memory cache without warning that Vercel's Runtime Cache is unavailable.
process.env.RUNTIME_CACHE_DISABLE_BUILD_CACHE = "true";

ensurePgUrlIsTemporaryTestServer();

filterConsoleLogSpam();
removeNodeLocalStorageGlobal();
