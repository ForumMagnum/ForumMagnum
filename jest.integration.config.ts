import config from "./jest.config";

const base = "packages/lesswrong/integrationTests";

export default async () => ({
  ...(await config()),
  testMatch: [
    `<rootDir>/${base}/**/?(*.)+(spec|test|tests).[tj]s?(x)`,
  ],
  globalSetup: `<rootDir>/${base}/globalSetup.ts`,
  globalTeardown: `<rootDir>/${base}/globalTeardown.ts`,
  setupFiles: [
    `<rootDir>/${base}/testPreSetup.ts`,
  ],
  // minipg 0.3 resets connections when more than six are being opened at the same moment (seen on macOS). A worker
  // opens at most PG_MAX_CONNECTIONS at once, which the integration scripts in package.json set to 2.
  maxWorkers: 3,
  coverageDirectory: "<rootDir>/integration-coverage/",
  coveragePathIgnorePatterns: [
    ...(await config()).coveragePathIgnorePatterns ?? [],
    "/unitTests/",
  ],
  globals: {
    ...(await config()).globals ?? {},
    bundleIsIntegrationTest: true,
  },
});
