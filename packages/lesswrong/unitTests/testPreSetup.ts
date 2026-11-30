import 'regenerator-runtime/runtime';
import { filterConsoleLogSpam } from '../lib/consoleFilters';
import { disableFragmentWarnings } from 'graphql-tag';

filterConsoleLogSpam();
disableFragmentWarnings();

// Node 25+ has a `localStorage` global that prints an ExperimentalWarning the first time it's read, which lib0 (a
// Yjs dependency) does on import. Remove it from node-environment tests, which leaves them with the same globals
// as on Node 24. (In jsdom-environment tests, `localStorage` is jsdom's and has to stay.)
if (typeof window === "undefined") {
  Reflect.deleteProperty(globalThis, "localStorage");
}


// Workaround for TextEncoder being missing from the environment that jest
// sets up for unit tests, which causes a crash on import of pg-promise.
import { TextEncoder } from 'util';
Object.assign(global, { TextEncoder });
