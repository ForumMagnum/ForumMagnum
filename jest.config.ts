/*
 * For a detailed explanation regarding each configuration property and type check, visit:
 * https://jestjs.io/docs/en/configuration.html
 */

import nextJest from 'next/jest.js'
import { loadEnvConfig } from '@next/env'

const createJestConfig = nextJest({
  dir: './',
})

// next/jest loads dotenv files, including the `.env` that our run scripts sync from Vercel. Without this, local
// tests would run with whichever environment was last synced (its database URL, API keys and settings) and
// behave differently from CI, which has no `.env`. By now the files are already loaded, so this call only
// returns what was read from them.
function removeVariablesLoadedFromDotenvFiles() {
  const { parsedEnv } = loadEnvConfig('./');
  for (const name of Object.keys(parsedEnv ?? {})) {
    delete process.env[name];
  }
}

export default () => createJestConfig({
  // All imported modules in your tests should be mocked automatically
  // automock: false,

  // Stop running tests after `n` failures
  // bail: 0,

  // The directory where Jest should store its cached dependency information
  // cacheDirectory: "/tmp/jest_rt",

  // Automatically clear mock calls and instances between every test
  clearMocks: false,

  // Indicates whether the coverage information should be collected while executing the test
  // collectCoverage: false,

  // An array of glob patterns indicating a set of files for which coverage information should be collected
  collectCoverageFrom: [
    "<rootDir>/packages/lesswrong/**/*.{js,jsx,ts,tsx}",
  ],

  // The directory where Jest should output its coverage files
  // coverageDirectory: "<rootDir>/unit-coverage/",

  // An array of regexp pattern strings used to skip coverage collection
  coveragePathIgnorePatterns: [
    "/node_modules/",
    "/migrations/",
    "/manualMigrations/",
    "/vendor/",
  ],

  // Indicates which provider should be used to instrument code for coverage
  // coverageProvider: "babel",

  // A list of reporter names that Jest uses when writing coverage reports
  // coverageReporters: [
  //   "json",
  //   "text",
  //   "lcov",
  //   "clover"
  // ],

  // An object that configures minimum threshold enforcement for coverage results
  // coverageThreshold: undefined,

  // A path to a custom dependency extractor
  // dependencyExtractor: undefined,

  // Make calling deprecated APIs throw helpful error messages
  // errorOnDeprecated: false,

  // Force coverage collection from ignored files using an array of glob patterns
  // forceCoverageMatch: [],

  // A path to a module which exports an async function that is triggered once before all test suites
  // globalSetup: undefined,

  // A path to a module which exports an async function that is triggered once after all test suites
  // globalTeardown: undefined,

  // A set of global variables that need to be available in all test environments
  globals: {
    bundleIsServer: true,
    bundleIsTest: true,
    bundleIsIntegrationTest: false,
    bundleIsCodegen: false,
    bundleIsE2E: false,
    bundleIsProduction: false,
    bundleIsMigrations: false,
    enableVite: false,
    defaultSiteAbsoluteUrl: "",
  },

  // The maximum amount of workers used to run your tests. Can be specified as % or a number. E.g. maxWorkers: 10% will use 10% of your CPU amount + 1 as the maximum worker number. maxWorkers: 2 will use a maximum of 2 workers.
  // maxWorkers: "50%",

  // An array of directory names to be searched recursively up from the requiring module's location
  // moduleDirectories: [
  //   "node_modules"
  // ],

  // An array of file extensions your modules use
  // moduleFileExtensions: [
  //   "js",
  //   "json",
  //   "jsx",
  //   "ts",
  //   "tsx",
  //   "node"
  // ],

  // An array of regexp pattern strings, matched against all module paths before considered 'visible' to the module loader
  // modulePathIgnorePatterns: [],

  // Activates notifications for test results
  // notify: false,

  // An enum that specifies notification mode. Requires { notify: true }
  // notifyMode: "failure-change",

  // A preset that is used as a base for Jest's configuration
  // preset: "",

  // Run tests from one or more projects
  // projects: undefined,

  // Use this configuration option to add custom reporters to Jest
  // reporters: undefined,

  // Automatically reset mock state between every test
  // resetMocks: false,

  // Reset the module registry before running each individual test
  // resetModules: false,

  // A path to a custom resolver
  // resolver: undefined,

  // Automatically restore mock state between every test
  // restoreMocks: false,

  // The root directory that Jest should scan for tests and modules within
  // rootDir: undefined,

  // A list of paths to directories that Jest should use to search for files in
  // roots: [
  // ],

  // Allows you to use a custom runner instead of Jest's default test runner
  // runner: "jest-runner",

  // The paths to modules that run some code to configure or set up the testing environment before each test
  // setupFiles: [
  //   require.resolve('regenerator-runtime/runtime'),
  // ],

  // A list of paths to modules that run some code to configure or set up the testing framework before each test
  // setupFilesAfterEnv: [],

  // The number of seconds after which a test is considered as slow and reported as such in the results.
  // slowTestThreshold: 5,

  // A list of paths to snapshot serializer modules Jest should use for snapshot testing
  // snapshotSerializers: [],

  // The test environment that will be used for testing
  // testEnvironment: "node",

  // Options that will be passed to the testEnvironment
  // testEnvironmentOptions: {},

  // Adds a location field to test results
  // testLocationInResults: false,

  // The glob patterns Jest uses to detect test files
  // testMatch: [
  // ],

  // An array of regexp pattern strings that are matched against all test paths, matched tests are skipped
  // testPathIgnorePatterns: [
  //   "/node_modules/"
  // ],

  // The regexp pattern or array of patterns that Jest uses to detect test files
  // testRegex: [],

  // This option allows the use of a custom results processor
  // testResultsProcessor: undefined,

  // This option allows use of a custom test runner
  // testRunner: "jasmine2",

  // This option sets the URL for the jsdom environment. It is reflected in properties such as location.href
  // testURL: "http://localhost",

  // Setting this value to "fake" allows the use of fake timers for functions such as "setTimeout"
  // timers: "real",

  // A map from regular expressions to paths to transformers
  // transform: {
  //   "^.+\\.(js|jsx|ts|tsx)$": [
  //     "<rootDir>/esbuild-jest-vendored.js",
  //     {
  //       sourcemap: true,
  //       // format: "esm",
  //     },
  //   ],
  // },

  moduleNameMapper: {
    // Should match "paths" in tsconfig.json
    "@/client/(.*)": "<rootDir>/packages/lesswrong/stubs/client/$1",
    "@/(.*)": "<rootDir>/packages/lesswrong/$1",
    // An incantation found at https://github.com/axios/axios/issues/5101
    '^axios$': require.resolve('axios'),
    // geist's font modules are ESM and call next/font/local at module scope,
    // which only works under the Next build.
    "^geist/font/(sans|mono)$": "<rootDir>/packages/lesswrong/stubs/geistFont.ts",
    // The vendored Excalidraw build uses browser globals at module scope. (By
    // the time imports get here, the @excalidraw/excalidraw path alias has been
    // replaced with a relative path to excalidraw/dist/index.)
    "(^|/)excalidraw/dist/index(\\.js)?$": "<rootDir>/packages/lesswrong/stubs/excalidraw.ts",
    // react-dom/server.edge is apparently needed instead of react-dom/server to avoid this error:
    // > Uncaught ReferenceError: MessageChannel is not defined
    // See https://github.com/facebook/react/issues/31827#issuecomment-2563094822
    // While that issue is in the context of MessageChannel being used by
    // React Server Components, the issue where this crashes the unit-test
    // environment for us is actually upon importing draft-convert, which has
    // nothing to do with that. I guess React 19 contains a broken polyfill or
    // something?
    "react-dom/server": "react-dom/server.edge",
    // eld's package.json exports only have an "import" condition, which jest's
    // CommonJS resolver doesn't match.
    "^eld/(\\w+)$": "<rootDir>/node_modules/eld/src/entries/static.$1.js",
  },

  // An array of regexp pattern strings that are matched against all modules before the module loader will automatically return a mock for them
  // unmockedModulePathPatterns: undefined,

  // Indicates whether each individual test should be reported during the run
  // verbose: undefined,

  // An array of regexp patterns that are matched against all source file paths before re-running tests in watch mode
  // watchPathIgnorePatterns: [],

  // Whether to use watchman for file crawling
  // watchman: true,
})().then(config => {
  removeVariablesLoadedFromDotenvFiles();

  // react-instantsearch contains a file (connectors.js) that requires
  // compilation, which is technically not kosher for things that live in
  // node_modules. By default, jest will not compile it and try to use it
  // as-is, causing unit tests with an import path leading to that file to
  // fail (even if it's an indirect import and nothing from the library is
  // actually exercised by the test). To fix this, we override jest's default
  // transformIgnorePatterns, telling it that it can skip transforming things
  // inside node_modules... except for react-instantsearch.
  //
  // This issue appears in react-instantsearch starting in 6.9.0. We upgrade
  // from 6.8.2 to 6.40.4 for React 18 compatibility. There's also a
  // react-instantsearch 7.x, which might fix this issue, but it has major API
  // changes. If we've done *that* upgrade, this block might no longer be
  // necessary.
  //
  // This block needs to live here because otherwise it gets overriden by the
  // default `transformIgnorePatterns` from `createJestConfig`.
  const transpileNodeModules = [
    "react-instantsearch",
    "@extractus",
    "boolbase",
    "css-select",
    "css-what",
    "cssomnom",
    "nth-check",
    "react-error-boundary",
    "jsdom",
    "html-encoding-sniffer",
    "@exodus/bytes",
    "@csstools/*",
    "parse5",
    "@truto/turndown-plugin-gfm",
    "@workflow/serde",
    // sanitize-html 2.17.7 uses ESM-only htmlparser2 12 and its DOM dependencies.
    // Include sanitize-html so nested node_modules paths are transformed too.
    "sanitize-html",
    "htmlparser2",
    "domelementtype",
    "domhandler",
    "domutils",
    "dom-serializer",
    "entities",
    "uuid",
    "hailbox",
    "eld",
  ];
  
  config.transformIgnorePatterns = [
    `/node_modules/(?!(?:${transpileNodeModules.join("|")})/)`,
  ];
  return config;
});
