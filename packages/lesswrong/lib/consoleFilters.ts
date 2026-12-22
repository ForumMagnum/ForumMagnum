// This file runs in a quirky jest execution environment - importing things might break
// unexpectedly in unit tests. Try not to import anything.

export const wrapConsoleLogFunctions = (wrapper: (originalFn: any, ...message: any[]) => void) => {
  for (let functionName of ["log", "info", "warn", "error", "trace"] as const) {
    // eslint-disable-next-line no-console
    const originalFn = console[functionName];
    if (originalFn.name === functionName) {
      const wrappedFn = (...message: any[]) => {
        wrapper(originalFn, ...message);
      };

      // eslint-disable-next-line no-console
      console[functionName] = wrappedFn;
    }
  }
}

// Node 25+ has a `localStorage` global that prints an ExperimentalWarning the first time it's read, which lib0 (a
// Yjs dependency) does on import. This removes it from jest's node-environment tests, which leaves them with the
// same globals as on Node 24. (In jsdom-environment tests, `localStorage` is jsdom's and has to stay.)
export const removeNodeLocalStorageGlobal = () => {
  if (typeof window === "undefined") {
    Reflect.deleteProperty(globalThis, "localStorage");
  }
}

export const filterConsoleLogSpam = () => {
  // Suppress this deprecation warning because MaterialUI is on an old version that 
  // produces a separate warning for every unit test.
  const oldWarn = console.warn; //eslint-disable-line no-console
  console.warn = (...message: any[]) => { //eslint-disable-line no-console
    if (message[0]?.indexOf?.("React.createFactory() is deprecated") >= 0) {
      return;
    }
    oldWarn(...message);
  }
}
