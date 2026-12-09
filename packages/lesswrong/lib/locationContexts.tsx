"use client";
import React, { createContext, useLayoutEffect, useState } from "react";
import type { RouterLocation } from "./routeChecks/parseRoute";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

export interface LocationStore {
  get: () => RouterLocation,
  subscribe: (listener: () => void) => () => void,
  set: (location: RouterLocation) => void,
  notify: () => void,
}

function createLocationStore(): LocationStore {
  let currentLocation: RouterLocation|null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => currentLocation!,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    set: (location) => { currentLocation = location; },
    notify: () => {
      for (const listener of [...listeners]) {
        listener();
      }
    },
  };
}

export const LocationStoreProvider = ({ location, children }: {
  location: RouterLocation,
  children: React.ReactNode,
}) => {
  const [store] = useState(createLocationStore);
  store.set(location);
  useLayoutEffect(() => store.notify(), [store, location]);
  return <SubscribeLocationContext.Provider value={store}>
    {children}
  </SubscribeLocationContext.Provider>;
}

export const LocationContext = createContext<RouterLocation|null>(null);
export const SubscribeLocationContext = createContext<LocationStore|null>(null);
export const NavigationContext = createContext<{ history: AppRouterInstance }|null>(null);
