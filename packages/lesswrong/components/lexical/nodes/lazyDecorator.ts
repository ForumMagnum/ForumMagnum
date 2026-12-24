import React from 'react';

/**
 * Wraps the component that's rendered by a Lexical node's `decorate` method.
 * Server-side code uses the node classes to convert documents, without
 * rendering them. If it can reach the component from there, then the component
 * and everything it imports (including most of the editor) goes into the JS of
 * every page. So `load` has to be null on the server. The caller checks that
 * with `typeof window`, since the bundler only leaves out the import if the
 * check is next to it.
 */
export function lazyDecorator<P>(load: (() => Promise<{ default: React.ComponentType<P> }>) | null) {
  return React.lazy(load ?? (() => {
    throw new Error("Lexical nodes can't be rendered on the server");
  }));
}
