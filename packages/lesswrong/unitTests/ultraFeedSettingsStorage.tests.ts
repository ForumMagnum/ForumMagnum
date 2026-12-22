import { readStoredSettings, writeStoredSettings } from "../components/hooks/useUltraFeedSettings";
import { getDefaultSettingsForDevice, ULTRA_FEED_SETTINGS_KEY } from "../components/ultraFeed/ultraFeedSettingsTypes";

const originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

function restoreLocalStorage() {
  if (originalLocalStorageDescriptor) {
    Object.defineProperty(globalThis, "localStorage", originalLocalStorageDescriptor);
  } else {
    Reflect.deleteProperty(globalThis, "localStorage");
  }
}

describe("UltraFeed settings localStorage helpers", () => {
  afterEach(() => {
    restoreLocalStorage();
    jest.restoreAllMocks();
  });

  it("returns null when reading localStorage throws", () => {
    const quotaExceededError = new Error("QuotaExceededError");
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: () => {
          throw quotaExceededError;
        },
      },
    });

    expect(readStoredSettings(getDefaultSettingsForDevice("desktop"))).toBeNull();
    expect(consoleError.mock.calls).toEqual([[quotaExceededError]]);
  });

  it("returns false when writing localStorage throws", () => {
    const quotaExceededError = new Error("QuotaExceededError");
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        setItem: () => {
          throw quotaExceededError;
        },
      },
    });

    expect(writeStoredSettings(getDefaultSettingsForDevice("desktop"))).toBe(false);
    expect(consoleError.mock.calls).toEqual([[quotaExceededError]]);
  });

  it("reads and writes settings when localStorage is available", () => {
    const storedValues = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => storedValues.get(key) ?? null,
        setItem: (key: string, value: string) => {
          storedValues.set(key, value);
        },
      },
    });

    const settings = getDefaultSettingsForDevice("desktop");
    expect(writeStoredSettings(settings)).toBe(true);
    expect(storedValues.has(ULTRA_FEED_SETTINGS_KEY)).toBe(true);
    expect(readStoredSettings(settings)).toEqual(settings);
  });
});
