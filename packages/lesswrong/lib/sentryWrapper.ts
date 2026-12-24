// eslint-disable-next-line no-restricted-imports
import { captureException, dedupeIntegration, extraErrorDataIntegration, getIsolationScope, init, withIsolationScope } from '@sentry/nextjs';
// eslint-disable-next-line no-restricted-imports
import type { Scope } from '@sentry/nextjs';

/**
 * The parts of Sentry that we use. If this was the whole module, then all of it
 * would be in the JS of every page, including things like session replay.
 */
const Sentry = { dedupeIntegration, extraErrorDataIntegration, getIsolationScope, init };

export function getSentry(): typeof Sentry | null {
  return Sentry;
}

// eslint-disable-next-line no-barrel-files/no-barrel-files
export { captureException, withIsolationScope };
// eslint-disable-next-line no-barrel-files/no-barrel-files
export type { Scope };
