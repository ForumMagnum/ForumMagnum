// eslint-disable-next-line no-restricted-imports
import * as Sentry from '@sentry/nextjs';
// eslint-disable-next-line no-restricted-imports
import type { ErrorEvent, Scope, StackFrame } from '@sentry/nextjs';

export function getSentry(): typeof Sentry | null {
  return Sentry;
}

export const captureException = Sentry.captureException;
export const withIsolationScope = Sentry.withIsolationScope;

// eslint-disable-next-line no-barrel-files/no-barrel-files
export type { ErrorEvent, Scope, StackFrame };
