"use client";
import React, { createContext, useEffect, useLayoutEffect, useState } from "react";
import type { RouterLocation } from "./routeChecks/parseRoute";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

export interface LocationStore {
  get: () => RouterLocation,
  isChanging: () => boolean,
  subscribe: (listener: () => void) => () => void,
}

interface WritableLocationStore extends LocationStore {
  render: (location: RouterLocation) => void,
  commit: (location: RouterLocation) => void,
  notify: () => void,
}

function createLocationStore(initialLocation: RouterLocation): WritableLocationStore {
  let committedLocation = initialLocation;
  let renderedLocation = initialLocation;
  const listeners = new Set<() => void>();
  return {
    get: () => committedLocation,
    isChanging: () => renderedLocation !== committedLocation,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    render: (location) => { renderedLocation = location; },
    commit: (location) => { committedLocation = location; },
    notify: () => {
      for (const listener of [...listeners]) {
        listener();
      }
    },
  };
}

// `get` returns the committed location. While a render with a new location is
// in flight, which location a component should read depends on which render
// it is part of, so subscribers read RenderedLocationContext instead (see
// useSubscribedLocation). Listeners are notified in a passive effect, after a
// page that Activity hid in the same commit has unsubscribed.
export const LocationStoreProvider = ({ location, children }: {
  location: RouterLocation,
  children: React.ReactNode,
}) => {
  const [store] = useState(() => createLocationStore(location));
  store.render(location);
  useLayoutEffect(() => store.commit(location), [store, location]);
  useEffect(() => store.notify(), [store, location]);
  return <SubscribeLocationContext.Provider value={store}>
    <RenderedLocationContext.Provider value={location}>
      {children}
    </RenderedLocationContext.Provider>
  </SubscribeLocationContext.Provider>;
}

export const LocationContext = createContext<RouterLocation|null>(null);
export const SubscribeLocationContext = createContext<LocationStore|null>(null);
export const RenderedLocationContext = createContext<RouterLocation|null>(null);
export const NavigationContext = createContext<{ history: AppRouterInstance }|null>(null);
