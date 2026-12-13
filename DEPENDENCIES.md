# Dependencies

Read this before you add, upgrade, remove or replace a library in this
repository, or before you bring code in from another project (such as
`OSAIDefense/www`). It lists the libraries in use, what each one does, and
the known problems. The facts below are a snapshot of commit `c67405e674`
(2026-12-13). `npm outdated` and `npm view` figures are from the same day.
Check a fact before you rely on it; section 11 gives the commands.

## 1. Rules before you add a library

1. Use the library that already does the job (sections 3 and 4). The repo
   already has duplicates for positioning, dates, math, diffs, editors and
   schemas (section 4). Do not add another one.
2. Pick the modern side of each duplicate: zod (not simpl-schema or io-ts),
   `@tanstack/react-form`, Lexical (not CKEditor or draft-js), `react-popper`
   with `@popperjs/core` or `@floating-ui/react` (not `popper.js`), `ai` for
   LLM calls, plain `fetch` (not `request` or `axios`).
3. Declare every package you import in the `package.json` of the package that
   imports it. Many imports resolve only because another package hoists them
   (section 8). Do not add more.
4. Put `@types/*` packages in `devDependencies`, at the major version of the
   runtime package.
5. Keep fork-only changes out of upstream files, as `OSAI.md` says. A new
   dependency in the root `package.json` is an upstream-file edit and makes
   upstream merges harder. Prefer to send general fixes to
   `ForumMagnum/ForumMagnum` and merge them in.
6. Markdown: the repo renders Markdown with `markdown-it` 14 and its plugins
   (`packages/lesswrong/lib/utils/markdownItPlugins.ts`). Content from `www`
   (Markdown in `md/`, no `package.json`, no renderer) needs no new Markdown
   library. Do not add remark, MDX or marked for it.

## 2. Platform

| Part | What it is |
|---|---|
| Runtime | Node `>=24.13.0 <25` (`.nvmrc` v24.13). `scripts/postinstall.sh` requires Node 24 |
| Framework | Next.js 16.4.6, App Router; React 19.2.4 |
| Language | TypeScript 5.9.3; `npm run tsc` uses `tsgo` (`@typescript/native-preview` 7) |
| Package manager | npm; `.npmrc` sets `legacy-peer-deps=true`, which hides peer conflicts at install time |
| Database | PostgreSQL with pgvector, through `pg-promise` 12 |
| API | GraphQL on Apollo Server 4 (end of life, section 7), Apollo Client 4 |
| Hosting | Vercel, with 6 cron schedules in `vercel.json`. Upstream deploys the Hocuspocus server to Fly.io (`fly/hocuspocusServer/fly.toml`); collaboration is off unless `HOCUSPOCUS_URL` is set at build time |
| Size | About 4,950 TS and JS files: 2,003 in `components/`, 1,387 in `server/`, 918 in `lib/` |

Package counts: the root `package.json` declares 217 `dependencies` and 51
`devDependencies`. 58 of them are `@types/*`, and 55 of those are wrongly in
`dependencies`. The root lockfile holds 2,719 packages. Three sub-packages
have their own `package.json` and lockfile:

| Sub-package | Purpose | Lockfile entries |
|---|---|---|
| `ckEditor/` | CKEditor 5 webpack build (legacy editor) | 732 |
| `excalidraw/` | Vendored Excalidraw, built by `postinstall` | 193 |
| `fly/hocuspocusServer/` | Yjs collaboration server | 47 |

`eslint-plugin-local/` has a `package.json` and no lockfile.

## 3. Backend libraries by role

Backend means `packages/lesswrong/server`, `app/api`, `app/graphql`, route
handlers, `middleware.ts`, `instrumentation.js`, `migrate.ts` and
`fly/hocuspocusServer`.

| Role | Libraries | Where |
|---|---|---|
| HTTP | `next` route handlers | `app/**/route.ts`; `middleware.ts:35` does redirects, the clientId cookie and status codes |
| GraphQL | `@apollo/server` 4.13, `@as-integrations/next` 3.2, `graphql` 16, `graphql-tag`, `@graphql-tools/schema` (transitive, pinned in `overrides`), `dataloader`, `apollo-errors` | `app/graphql/route.ts`, `app/api/streamGraphql/route.ts`, `server/vulcan-lib/apollo-server/initGraphQL.ts` |
| Database | `pg-promise` 12, pgvector, `@centreforeffectivealtruism/umzug` (a fork of Umzug) for migrations | `server/sqlConnection.ts`, `server/migrations/meta/umzug.ts`. `server/sql/Query.ts` compiles Mongo-style selectors (`$set`, `$gt`) to SQL. No MongoDB runs |
| One-off import | `mysql2` | `server/scripts/arbitalImport/` only |
| Auth | `bcrypt` 6, `jsonwebtoken` 9, `crypto-js` (sha1 only), `google-auth-library` (Google Drive linking), hand-written Google and GitHub OAuth, a first-party OAuth 2 provider for MCP and agents | `server/vulcan-lib/apollo-server/passwordHelpers.ts`, `authentication.tsx`, `lib/auth/`, `server/oauth/`. The fork adds a Turnstile check in `server/osai/checkSignupIsHuman.ts` |
| Email | Resend through `fetch` when `RESEND_API_KEY` is set, `mailgun.js` otherwise; `juice` inlines CSS; vendored `react-html-email` | `server/emails/sendEmail.ts`, `server/mailgun/mailgunSend.ts`, `server/vendor/react-html-email` |
| Search | `@elastic/elasticsearch` 8.7. `algoliasearch` 3 is imported as types only | `server/search/elastic/ElasticClient.ts`; `private_elasticsearch_disableElastic` turns it off |
| LLM and AI | `ai` 6 (main path, about 20 files, uses the Vercel AI Gateway), `@anthropic-ai/sdk` 0.78, `openai` 6 (types and old scripts), `voyageai` 0.0.8 (embeddings), `js-tiktoken`, `@fal-ai/client` (cover-art scripts), `@modelcontextprotocol/sdk`, `@vercel/sandbox` 2.0.0-beta.21 | `server/languageModels/`, `app/api/mcp/`, `server/research/sandbox/sandboxManager.ts` |
| Content conversion | `draft-js` 0.10 and `draft-convert` (old documents), `turndown` 4, `markdown-it` 14 with 4 plugins, `mathjax-full` 3 (server only), `cheerio` 1.0.0-rc.9, `jsdom` 26, `linkedom`, `htmlparser2` (one script), `sanitize-html`, `html-to-text`, `@extractus/article-extractor`, `feedparser-promised`, `rss` | `server/editor/conversionUtils.ts`, `server/rss-integration/cron.ts`, `server/rss.ts` |
| Images and media | `cloudinary` (unsigned upload presets; the server SDK appears in one script only), `@vercel/blob` (narration audio), `jimp` 2, `sharp` (undeclared, comes with `next`) | `server/emails/mathImages.ts`, `server/narration/` |
| Integrations | `stripe` 17, `@slack/web-api` 7, `twitter-api-v2`, `intercom-client` 5, `recombee-api-client` 4, `@googlemaps/google-maps-services-js` | One file each |
| Observability | `@sentry/nextjs` 11.17, in-house perf metrics | `sentry.server.config.ts`, `instrumentation.js`, `server/perfMetrics`. Sentry is off without `NEXT_PUBLIC_SENTRY_DSN` |
| Collaboration | `yjs` 13.6; Hocuspocus server 3.4 in `fly/`, provider 2.15 in the app | `fly/hocuspocusServer/src/index.ts`, `app/hocuspocusWebhook/` |
| Jobs | Vercel Cron, 6 schedules | `vercel.json`, `app/api/cron/` |
| Validation | `zod` 4 (about 70 files), `simpl-schema` 1 (schema layer), `io-ts` (crossposting only), `fp-ts` (types only) | |

## 4. Frontend libraries by role

Frontend means `components/`, `client/`, `themes/`, the shared `lib/`, and
`app/` pages and layouts. Components also render on the server under the App
Router: only 241 of 1,665 component `.tsx` files start with `"use client"`.

| Role | Libraries | Where |
|---|---|---|
| Routing | Next App Router. `react-router` 5 and `history` remain only for `matchPath` types and `createPath`/`parsePath` | `lib/routeUtil.tsx:4`, `lib/vendor/react-router/matchPath.ts` |
| Data | `@apollo/client` 4.0 (248 files), `@apollo/client-integration-nextjs` (partly vendored), GraphQL Codegen typed documents | `lib/crud/useQuery.ts`, `components/common/ApolloWrapper.tsx`, `npm run generate` |
| Styling | `jss` 10 with 6 `jss-plugin-*` packages, `classnames` (567 files), vendored Material-UI (323 files; imported by about 282 component files; an old pre-v4 API with no version marker), `geist` font (research pages) | `components/hooks/useStyles.tsx`, `lib/jssStyles.ts`, `lib/vendor/@material-ui` |
| Editors | Lexical 0.44 is the default (313 files, with vendored `lexical-react` and `lexical-yjs`). CKEditor 5 v49 opens existing documents only. Markdown is a per-user choice | `components/editor/Editor.tsx:174-191`, `components/lexical/`, `client/importCkEditor.ts` |
| Collaboration | `yjs`, `@hocuspocus/provider` 2.15, `y-indexeddb` | `components/lexical/collaboration.ts`, `lib/editor/postCollaboration.ts:6` |
| Forms | `@tanstack/react-form` 1.11 (27 files) | `components/tanstack-form-components/` |
| Positioning | `react-popper` 2 and `@popperjs/core` 2 at runtime; `popper.js` 1 for `Placement` types in about 20 files; `@floating-ui/react` in Lexical (undeclared) | `components/common/LWPopper.tsx` |
| Search UI | `react-instantsearch-dom`, `react-instantsearch-core`, `react-instantsearch` 6.40.4, over a custom client that implements the Algolia v3 interface and calls the app's own search endpoint | `components/common/SearchBar.tsx`, `lib/search/NativeSearchClient.ts` |
| Maps | `react-map-gl` 5.2.13, `react-geosuggest`, `react-globe.gl` with `three` (undeclared) | `components/community/`, `components/localGroups/`, `components/seasonal/` |
| Charts | `recharts` 2.1.4, one file | `components/analytics/AnalyticsGraph.tsx` |
| Dates | `moment` (104 files), `moment-timezone`, `react-datepicker` 8 (forms), `react-day-picker` 9 and `date-fns` (Lexical date node; `date-fns` undeclared) | |
| Math and code | `katex` (Lexical), MathJax 3.1.2 loaded from the jsDelivr CDN at runtime, `prismjs` | `components/editor/lexicalPlugins/math/loadMathJax.ts:104` |
| Drag and drop | `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` (undeclared) | `components/form-components/sortableList.tsx` |
| AI chat UI | `@ai-sdk/react` (`useChat`, one component) | `components/common/HomeDesignChatPanel.tsx` |
| Diagrams | Vendored Excalidraw (upstream commit `a52cd20`), aliased as `@excalidraw/excalidraw` | `excalidraw/README.md`, `tsconfig-shared.json:35-39` |
| Support chat | `hailbox` (a GitHub release tarball; off unless `hailboxUrl` is set), vendored `react-intercom` | `components/layout/HailboxWrapper.tsx` |
| Errors | Sentry client | `instrumentation-client.js` |
| Analytics | In-house; no third-party analytics package | `lib/analyticsEvents.tsx` |

Libraries that do the same job:

| Job | Libraries |
|---|---|
| Positioning | `popper.js` 1, `@popperjs/core` 2 with `react-popper`, `@floating-ui/react` |
| Dates | `moment`, `date-fns`; `react-datepicker`, `react-day-picker` |
| Math | KaTeX, `mathjax-full` (server), MathJax from a CDN (client) |
| Diff | `diff` 8 (`app/api/agent/replaceWidget/route.ts`), `diff-match-patch`, vendored `node-htmldiff` |
| Editors | Lexical, CKEditor, Markdown, and draft-js on the server for conversion |
| Schemas | `zod`, `simpl-schema`, `io-ts` |

## 5. Build, test and tooling

| Job | Libraries | Notes |
|---|---|---|
| Typecheck | `tsgo`, `typescript` 5.9 | `npm run tsc` |
| Lint | `eslint` 8.57 (unsupported), `@typescript-eslint/*` 8, `eslint-plugin-react`, `-react-hooks`, `-import`, `-unused-imports`, `-no-barrel-files`, `-babel`, `@next/eslint-plugin-next`, `@stylistic/eslint-plugin-ts`, local `eslint-plugin-local` | `.eslintrc.js`. CI runs lint and typecheck only (`.github/workflows/osaiChecks.yaml`) |
| Unit and integration tests | `jest` 29 with Next's SWC transform, `jest-environment-jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `chai`, `chai-as-promised`, `lolex` | `jest.unit.config.ts`, `jest.integration.config.ts` |
| End-to-end tests | `@playwright/test` 1.43 | `playwright.config.ts` |
| Code generation | `@graphql-codegen/cli` 6 with `client-preset` and `introspection` | `codegen.ts`. `codegen.yml` names an uninstalled `fragment-matcher` plugin and looks stale |
| Scripts | `ts-node` with `@swc/core`, `tsconfig-paths`, `ts-morph` (codemods), `sql-formatter`, `glob`, `papaparse` | `npm run repl`, `npm run migrate` |
| Analysis | `dependency-cruiser`, `@next/bundle-analyzer` | `npm run depcruise` |
| Bundling | Next (Turbopack); `esbuild` 0.25 for the research sandbox; webpack 5 in `ckEditor/`; esbuild 0.19 in `excalidraw/` | |

## 6. Legacy code and unfinished migrations

| Item | State |
|---|---|
| Vulcan and Meteor naming | `vulcan-lib/` directories, a Meteor-style client-side sha256 before bcrypt, a legacy LessWrong 1 sha1 login path |
| Mongo-style query API on Postgres | Core to the data layer; compiled to SQL in `server/sql/Query.ts` |
| Vendored Material-UI | Imported by about 282 component files |
| JSS styling | `registerComponent`'s `styles` option and `theme.spacing.unit` are deprecated (see `AGENTS.md`) |
| `react-router` 5 and `history` | Reduced to two path helpers and types |
| `popper.js` 1 | Type imports only; `@popperjs/core` exports the same `Placement` type |
| CKEditor 5 | Kept for existing documents. Its build needs `--openssl-legacy-provider` and uses `uglifyjs-webpack-plugin` from the webpack 4 era |
| draft-js | Server conversion only; draft-js documents convert to Lexical when opened |
| Algolia and InstantSearch 6 | The UI library is deprecated; the backend is already Elasticsearch |
| Lexical playground leftovers | `PrettierButton/`, `CodeHighlightShikiPlugin/` and `utils/docSerialization.ts` under `components/lexical/` import `prettier`, `@lexical/code-shiki` and `@lexical/file`, which are not installed. They sit under `@ts-ignore` or `@ts-nocheck`, and their only callers are commented out. Delete them and run `npm run tsc` to confirm |
| Stubbed tests | `unitTests/commentsItem.tests.tsx` and `moderation.frontend.tests.ts` keep `enzyme`, `meteor` and `apollo-client` imports inside comments |
| `scripts/brigaderCheck.ts` | Imports `mongodb`, which is not installed, so `npm run brigader-check` cannot run |
| Root `Dockerfile` | Uses Node 22.12 (the engines field needs 24.13) and runs `npm run production`, which does not exist. It is an upstream file |

## 7. Security-relevant findings

1. Apollo Server 4 reached end of life on 2026-01-26 and gets no security
   fixes. It serves both GraphQL endpoints. Moving to v5 or v6 also needs a
   compatible `@as-integrations/next`; check its peer range when you upgrade.
2. `server/vulcan-lib/apollo-server/authentication.tsx:334` loads `request`
   for reCAPTCHA verification. `request` is deprecated and undeclared. Two
   deprecated packages bring it in: `feedparser-promised` (used by the RSS
   import cron) and the old `jsdom` nested under `turndown` 4. The code
   runs only when the reCAPTCHA secret database setting is set. Replace the
   call with `fetch`.
3. Passwords are stored as bcrypt (cost 10) of a sha256. A legacy sha1 path
   still accepts LessWrong 1 hashes, through the discontinued `crypto-js`.
4. `hailbox` installs from a GitHub release URL. Only the lockfile integrity
   hash protects it.
5. Pre-release versions on server paths: `@vercel/sandbox` 2.0.0-beta.21
   (the research sandbox, which runs agent code) and `cheerio`
   1.0.0-rc.9.
6. `ckEditor/` depends on `ckeditor5-premium-features`, a commercial package
   that needs a licence key for its features. The fork removed the CKEditor
   Cloud account from its settings. Whether any premium feature still loads
   was not checked.
7. `npm audit` has not been run on this snapshot. It uploads the dependency
   tree to the npm registry. Run it in the root and in each sub-package
   before a large dependency change.

## 8. Dependency hygiene

Undeclared imports. These resolve only because a parent package hoists them,
so an upgrade of the parent can break them.

| Package | Used by | Comes with |
|---|---|---|
| `@lexical/list`, `@lexical/extension`, `@lexical/clipboard`, `@lexical/dragon` | About 40 editor files | Other `@lexical/*` packages |
| `jss-plugin-*` (6 packages) | `components/hooks/useStyles.tsx`, `lib/jssStyles.ts` | `jss-preset-default`, through `react-jss` |
| `@floating-ui/react`, `@floating-ui/react-dom` | Lexical, solstice globe | `react-datepicker` |
| `@dnd-kit/utilities` | 5 components | `@dnd-kit/core` |
| `three` | Solstice globe and shader | `react-globe.gl` |
| `date-fns` | Lexical date node | `react-datepicker`, `react-day-picker` |
| `sharp` | `server/emails/mathImages.ts`, a cover-image script | `next` |
| `axios` | `server/editor/googleDocUtils.ts` | `mailgun.js`, `@slack/web-api`, `intercom-client` |
| `history` | `lib/routeUtil.tsx` | `react-router` |
| `@graphql-tools/schema` | `initGraphQL.ts` | `@apollo/server` (pinned in `overrides`) |
| `request` | `authentication.tsx` | `feedparser-promised`, `turndown`'s `jsdom` |

Declared with no use found. A search of imports and of config strings found
nothing for these: `chokidar` (commented-out code only), `cross-env`,
`esbuild-visualizer`, `ts-jest`, `ts-loader` (root; `ckEditor/` has its own),
`eslint-config-ckeditor5` (root; `ckEditor/` has its own), and the Babel 7.11
and 7.12 set (`@babel/core`, `@babel/preset-env`, `@babel/preset-react`,
`@babel/preset-typescript`, `@babel/plugin-*`). The repo has no Babel config.
Run `npm run unit` after you remove them.

Keep these, though they look unused:

| Package | Why |
|---|---|
| `react-jss` | It brings in `jss-preset-default`, which supplies the 6 `jss-plugin-*` packages. Declare those first |
| `@swc/core` | `ts-node --swc` in the npm scripts |
| `@typescript/native-preview` | `tsgo`, the typecheck command |
| `@testing-library/dom` | Peer of `@testing-library/react` |
| `@ai-sdk/gateway` | No direct import; `ai` exports `gateway`. It may be declared to pin the version |
| `typescript-eslint-language-service` | Named in `tsconfig.json` |

`@types` problems:

- 55 `@types/*` packages are in `dependencies`. Move them to
  `devDependencies`.
- Major version differs from the runtime package: `@types/jsdom` 16 for
  `jsdom` 26, `@types/jest` 26 for `jest` 29, `@types/bcrypt` 3 for `bcrypt`
  6, `@types/crypto-js` 3 for 4, `@types/intercom-client` 2 for 5,
  `@types/turndown` 5 for 4, `@types/speakingurl` 13 for 9, `@types/rss`,
  `@types/warning`, `@types/lolex`. `@types/node` is 22 for a Node 24
  runtime.
- No runtime package: `@types/mocha`, `@types/react-router-dom`,
  `@types/react-helmet` (the app uses `react-helmet-async`),
  `@types/react-no-ssr`, `@types/gapi`, `@types/google__maps`,
  `@types/cookie-parser`, `@types/cors`.
- Not needed, because the runtime ships its own types: `@types/moment`,
  `@types/diff`.

## 9. Version currency

`npm outdated` lists 209 direct dependencies with a newer release. 122 are
at least one major version behind, or one 0.x minor behind. The full table is
in the appendix.

Deprecated on npm: `@apollo/server` 4 (end of life), `eslint` 8,
`@playwright/test` 1.43, `recharts` 2, `react-instantsearch-dom`, `popper.js`,
`react-geosuggest`, `mathjax-full`, `crypto-js`, `feedparser-promised`,
`node-abort-controller`, `@types/moment`, and the two
`@babel/plugin-proposal-*` packages. Unmaintained but not flagged:
`draft-js` (archived), `moment` (maintenance only), `request`, `lolex`
(renamed `@sinonjs/fake-timers`).

Upgrades that need care:

| Package | Installed, latest | Why it needs care |
|---|---|---|
| `lexical`, `@lexical/*` | 0.44.0, 0.54.0 | Ten pre-1.0 minors, each can break. Update the vendored `lib/vendor/lexical-react` and `lexical-yjs` at the same time |
| `@hocuspocus/provider` (app), `@hocuspocus/server` (`fly/`) | 2.15.3 and 3.4.3, 4.10.0 | Client and server are one major apart. Upgrade them together |
| `@apollo/server` | 4.13.0, 6.0.0 | End of life (section 7) |
| `@anthropic-ai/sdk` | 0.78.0, 1.20.0 | Crosses 1.0 |
| `@vercel/sandbox` | 2.0.0-beta.21, 5.3.1 | Beta pin, three majors behind |
| `react-map-gl` | 5.2.13, 8.1.3 | Three majors |
| `jsdom` | 26.1.0, 31.3.0 | Used for server-side Lexical |

Current or nearly current: `next`, `react`, `@apollo/client`,
`@sentry/nextjs`, `@tanstack/react-form`, `yjs`, `zod`, `pg-promise`,
`ckeditor5`, `@modelcontextprotocol/sdk`. Many packages are behind their own
declared range, so `npm update` alone would move them.

## 10. What the fork changes

The fork's `package.json` differs from upstream in one line: the engines
range `>=24.13.0 <25`. The fork changes behaviour through
`packages/lesswrong/server/settings/prodOsai.ts`:

- Turned off: Recombee, Intercom, annual review, events, narration and the
  OAuth login providers. Elasticsearch is off through an environment
  variable. The LessWrong service accounts for Sentry, LogRocket, Stripe,
  Mapbox and CKEditor Cloud are removed.
- Added: Resend email, a Turnstile signup check, the components in
  `components/osai/`, and `LessWrongOnlyLayout` guards on about 28 routes.
- Probably idle in production: `recombee-*` and `intercom-client` (turned
  off), `mailgun.js` (when Resend is set). Whether Stripe, Slack, Twitter and
  Google Maps run depends on keys that were not checked.

## 11. Check a fact again

```sh
# Where a package is imported
rg -l "from ['\"]<package>['\"/]|require\(['\"]<package>" packages app scripts

# What brings in an undeclared package
npm explain <package>

# How far behind the direct dependencies are (sends package names to the npm registry)
npm outdated
(cd ckEditor && npm outdated); (cd fly/hocuspocusServer && npm outdated); (cd excalidraw && npm outdated)

# Whether npm marks a version as deprecated
npm view <package>@<version> deprecated
```

Update this file in the same pull request as a dependency change.

## Appendix: direct dependencies of the root package

`@types/*` packages are left out (section 8). "Files importing it" counts
files per area: `ui` is `components/`, `client/` and `themes/`; `srv` is
`server/` and `app/api/`; `lib` is shared `lib/`; `app` is other `app/`
files; `vend` is vendored code; `tool` is root configs and `scripts/`; `sub`
is a sub-package. "none" means no import was found; tooling used by name in
configs or npm scripts shows as none.

| Package | Section | Range | Installed | Latest | Files importing it | Status |
|---|---|---|---|---|---|---|
| `@ai-sdk/gateway` | dep | `^3.0.219` | 3.0.220 | 4.0.167 | none | major behind |
| `@ai-sdk/react` | dep | `^3.0.315` | 3.0.317 | 4.0.201 | ui 1 | major behind |
| `@anthropic-ai/sdk` | dep | `0.78.0` | 0.78.0 | 1.20.0 | srv 6, lib 1 | major behind |
| `@apollo/client` | dep | `^4.0.4` | 4.0.4 | 4.3.11 | ui 218, lib 19, srv 6, test 2, app 2, vend 1 |  |
| `@apollo/client-integration-nextjs` | dep | `^0.14.5` | 0.14.5 | 0.14.5 | ui 1, vend 1, srv 1 |  |
| `@apollo/server` | dep | `^4.12.0` | 4.13.0 | 6.0.0 | app 1 | deprecated, major behind |
| `@as-integrations/next` | dep | `^3.2.0` | 3.2.0 | 4.1.0 | app 1 | major behind |
| `@babel/core` | dev | `7.12.3` | 7.12.3 | 8.1.7 | none | unused, major behind |
| `@babel/plugin-proposal-class-properties` | dev | `^7.12.1` | 7.12.1 | 7.18.6 | none | deprecated, unused |
| `@babel/plugin-proposal-optional-chaining` | dev | `^7.12.1` | 7.12.7 | 7.21.0 | none | deprecated, unused |
| `@babel/plugin-transform-react-jsx` | dev | `^7.12.11` | 7.12.11 | 8.1.5 | none | unused, major behind |
| `@babel/plugin-transform-runtime` | dev | `7.11.5` | 7.11.5 | 8.1.6 | none | unused, major behind |
| `@babel/preset-env` | dev | `7.11.5` | 7.11.5 | 8.1.5 | none | unused, major behind |
| `@babel/preset-react` | dev | `7.10.4` | 7.10.4 | 8.1.5 | none | unused, major behind |
| `@babel/preset-typescript` | dev | `^7.12.1` | 7.12.7 | 8.1.5 | none | unused, major behind |
| `@babel/runtime` | dep | `^7.26.10` | 7.29.10 | 8.1.7 | none | major behind |
| `@centreforeffectivealtruism/umzug` | dep | `^3.2.1` | 3.2.1 | 3.2.1 | srv 2 |  |
| `@ckeditor/ckeditor5-inspector` | dep | `^4.1.0` | 4.1.0 | 5.0.4 | ui 3 | major behind |
| `@dnd-kit/core` | dep | `^6.3.1` | 6.3.1 | 6.3.1 | ui 6 |  |
| `@dnd-kit/sortable` | dep | `^10.0.0` | 10.0.0 | 10.0.0 | ui 4 |  |
| `@elastic/elasticsearch` | dep | `^8.7.0` | 8.7.0 | 9.6.1 | srv 5 | major behind |
| `@extractus/article-extractor` | dep | `^7.2.6` | 7.3.1 | 9.0.1 | srv 1 | major behind |
| `@fal-ai/client` | dep | `1.9.1` | 1.9.1 | 1.11.0 | srv 2 |  |
| `@googlemaps/google-maps-services-js` | dep | `^3.1.13` | 3.4.2 | 3.4.2 | srv 1 |  |
| `@graphql-codegen/cli` | dev | `6.0.1` | 6.0.1 | 8.0.0 | tool 1, srv 1 | major behind |
| `@graphql-codegen/client-preset` | dev | `5.1.1` | 5.1.1 | 7.0.1 | none | major behind |
| `@graphql-codegen/introspection` | dev | `5.0.0` | 5.0.0 | 7.0.0 | none | major behind |
| `@graphql-typed-document-node/core` | dep | `^3.2.0` | 3.2.0 | 3.2.0 | ui 10, srv 2, lib 1, test 1 |  |
| `@heroicons/react` | dep | `^2.0.16` | 2.0.16 | 2.2.0 | ui 2 |  |
| `@hocuspocus/provider` | dep | `^2.15.0` | 2.15.3 | 4.10.0 | ui 4, srv 3 | major behind |
| `@lexical/code` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | ui 19, vend 1 | major behind |
| `@lexical/devtools-core` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | vend 1 | major behind |
| `@lexical/hashtag` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | ui 1, vend 1 | major behind |
| `@lexical/history` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | vend 2 | major behind |
| `@lexical/html` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | ui 11, srv 7, test 7, app 1 | major behind |
| `@lexical/link` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | ui 13, vend 4 | major behind |
| `@lexical/mark` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | ui 5, test 3, srv 1 | major behind |
| `@lexical/markdown` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | ui 3, vend 2 | major behind |
| `@lexical/overflow` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | ui 1, vend 1 | major behind |
| `@lexical/plain-text` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | vend 1 | major behind |
| `@lexical/rich-text` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | ui 11, vend 3 | major behind |
| `@lexical/selection` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | ui 11, vend 1 | major behind |
| `@lexical/table` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | ui 17, vend 1 | major behind |
| `@lexical/text` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | vend 4, ui 2 | major behind |
| `@lexical/utils` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | ui 92, vend 17, test 2, srv 1 | major behind |
| `@modelcontextprotocol/sdk` | dep | `^1.32.0` | 1.32.1 | 1.32.2 | srv 2 |  |
| `@next/bundle-analyzer` | dev | `^16.3.4` | 16.3.4 | 16.5.1 | tool 1 |  |
| `@next/env` | dev | `^16.4.6` | 16.4.6 | 16.5.1 | tool 2 |  |
| `@next/eslint-plugin-next` | dev | `^16.3.4` | 16.3.4 | 16.5.1 | none |  |
| `@playwright/test` | dev | `^1.43.1` | 1.43.1 | 1.66.0 | test 10 | deprecated |
| `@popperjs/core` | dep | `^2.11.5` | 2.11.5 | 2.11.8 | ui 3 |  |
| `@sentry/nextjs` | dep | `^11.17.0` | 11.17.0 | 11.27.0 | tool 2, lib 1, srv 1 |  |
| `@slack/web-api` | dep | `^7.10.0` | 7.10.0 | 8.8.0 | srv 2 | major behind |
| `@stylistic/eslint-plugin-ts` | dev | `^4.2.0` | 4.2.0 | 4.4.1 | none |  |
| `@swc/core` | dep | `^1.10.18` | 1.11.8 | 1.16.30 | none |  |
| `@tanstack/react-form` | dep | `^1.9.0` | 1.11.1 | 1.33.6 | ui 26, srv 1 |  |
| `@testing-library/dom` | dev | `^10.4.0` | 10.4.0 | 10.4.2 | none |  |
| `@testing-library/jest-dom` | dev | `^6.6.3` | 6.6.3 | 8.0.0 | test 3 | major behind |
| `@testing-library/react` | dev | `^16.0.3` | 16.3.0 | 16.3.3 | test 12 |  |
| `@truto/turndown-plugin-gfm` | dep | `^1.0.2` | 1.0.2 | 1.0.7 | srv 1 |  |
| `@typescript-eslint/eslint-plugin` | dev | `^8.32.1` | 8.32.1 | 8.75.0 | none |  |
| `@typescript-eslint/parser` | dev | `^8.32.1` | 8.32.1 | 8.75.0 | none |  |
| `@typescript/native-preview` | dep | `^7.0.0-dev.20260527.2` | 7.0.0-dev.20260527.2 | 7.0.0-dev.20260707.2 | none |  |
| `@vercel/blob` | dep | `2.9.0` | 2.9.0 | 2.9.0 | srv 2 |  |
| `@vercel/functions` | dep | `^3.1.0` | 3.1.0 | 4.0.0 | srv 3 | major behind |
| `@vercel/sandbox` | dep | `2.0.0-beta.21` | 2.0.0-beta.21 | 5.3.1 | srv 12 | major behind |
| `ai` | dep | `^6.0.312` | 6.0.314 | 7.1.5 | srv 21, ui 1 | major behind |
| `algoliasearch` | dep | `^3.29.0` | 3.35.1 | 5.67.0 | lib 2 | major behind |
| `apollo-errors` | dep | `^1.9.0` | 1.9.0 | 1.9.0 | srv 2, app 1 |  |
| `babel-jest` | dev | `^29.7.0` | 29.7.0 | 30.5.2 | tool 1 | major behind |
| `bcrypt` | dep | `^6.0.0` | 6.0.0 | 6.0.0 | srv 1 |  |
| `bowser` | dep | `^1.9.4` | 1.9.4 | 2.15.1 | lib 2, ui 1 | major behind |
| `chai` | dev | `^4.2.0` | 4.2.0 | 6.3.0 | test 11, vend 1 | major behind |
| `chai-as-promised` | dev | `^7.1.1` | 7.1.1 | 8.0.2 | test 2 | major behind |
| `cheerio` | dep | `1.0.0-rc.9` | 1.0.0-rc.9 | 1.2.0 | srv 11, lib 1, vend 1, test 1 |  |
| `chokidar` | dep | `^3.5.0` | 3.5.3 | 6.0.1 | none | unused, major behind |
| `ckeditor5` | dep | `49.0.0` | 49.0.0 | 49.2.1 | sub 44, ui 8, vend 1 |  |
| `classnames` | dep | `^2.2.6` | 2.2.6 | 2.5.1 | ui 520, vend 33, app 11, srv 3, sub 1 |  |
| `cloudinary` | dep | `^2.11.0` | 2.11.0 | 2.11.0 | srv 2 |  |
| `cross-env` | dev | `^7.0.3` | 7.0.3 | 10.1.0 | none | unused, major behind |
| `crypto-js` | dep | `^4.2.0` | 4.2.0 | 4.2.0 | srv 1 | deprecated |
| `csso` | dep | `^5.0.5` | 5.0.5 | 5.0.5 | srv 1 |  |
| `dataloader` | dep | `^2.2.2` | 2.2.3 | 2.2.3 | lib 3, srv 1 |  |
| `deepmerge` | dep | `^1.2.0` | 1.5.2 | 4.3.1 | ui 3 | major behind |
| `dependency-cruiser` | dev | `^17.0.1` | 17.0.1 | 18.9.1 | none | major behind |
| `diff` | dep | `^8.0.3` | 8.0.3 | 9.0.0 | srv 1 | major behind |
| `diff-match-patch` | dep | `^1.0.5` | 1.0.5 | 1.0.5 | vend 1 |  |
| `domhandler` | dep | `^5.0.3` | 5.0.3 | 6.0.1 | ui 1, lib 1, srv 1 | major behind |
| `draft-convert` | dep | `^2.1.2` | 2.1.10 | 2.1.13 | srv 1 |  |
| `draft-js` | dep | `^0.10.4` | 0.10.5 | 0.11.7 | srv 1 | major behind |
| `eld` | dep | `2.1.0` | 2.1.0 | 2.1.1 | ui 1 |  |
| `esbuild` | dep | `^0.25.0` | 0.25.0 | 0.28.2 | tool 1, srv 1 | major behind |
| `esbuild-visualizer` | dev | `^0.6.0` | 0.6.0 | 0.7.0 | none | unused, major behind |
| `eslint` | dev | `^8.41.0` | 8.57.0 | 10.17.0 | none | deprecated, major behind |
| `eslint-config-ckeditor5` | dev | `^9.0.0` | 9.1.0 | 24.0.0 | none | unused, major behind |
| `eslint-import-resolver-typescript` | dev | `^3.6.1` | 3.6.1 | 4.4.6 | none | major behind |
| `eslint-plugin-babel` | dev | `^5.3.1` | 5.3.1 | 5.3.1 | none |  |
| `eslint-plugin-import` | dev | `^2.29.1` | 2.29.1 | 2.32.0 | none |  |
| `eslint-plugin-local` | dev | `file:./eslint-plugin-local` |  |  | none |  |
| `eslint-plugin-no-barrel-files` | dev | `^1.2.1` | 1.2.1 | 3.0.0 | none | major behind |
| `eslint-plugin-react` | dev | `^7.37.5` | 7.37.5 | 7.37.5 | none |  |
| `eslint-plugin-react-hooks` | dev | `^7.0.1` | 7.0.1 | 7.1.1 | none |  |
| `eslint-plugin-unused-imports` | dev | `^4.4.1` | 4.4.1 | 4.4.1 | none |  |
| `fast-xml-parser` | dep | `^5.12.1` | 5.12.1 | 5.12.1 | tool 1, srv 1 |  |
| `feedparser-promised` | dep | `^1.2.2` | 1.5.0 | 2.0.1 | srv 3 | deprecated, major behind |
| `fp-ts` | dep | `^2.13.1` | 2.13.1 | 2.16.11 | lib 1, srv 1 |  |
| `geist` | dep | `^1.7.2` | 1.7.2 | 1.10.0 | app 1 |  |
| `glob` | dev | `^14.0.6` | 14.0.6 | 15.0.3 | srv 1, tool 1 | major behind |
| `google-auth-library` | dep | `^10.0.0` | 10.5.0 | 11.4.0 | app 1 | major behind |
| `graphql` | dep | `^16.11.0` | 16.11.0 | 17.1.0 | srv 20, lib 6, test 4, ui 1, vend 1, app 1 | major behind |
| `graphql-tag` | dep | `^2.12.6` | 2.12.6 | 2.13.0 | srv 210, lib 5, test 2, ui 1 |  |
| `hailbox` | dep | `https://github.com/LessWrong2/hailbox/releases/download/v0.1.2/hailbox-0.1.2.tgz` | 0.1.2 | 0.1.2 | ui 2 |  |
| `hepburn` | dep | `^1.2.0` | 1.2.0 | 1.3.0 | lib 1 |  |
| `html-lexer` | dep | `^0.4.1` | 0.4.1 | 0.5.0 | srv 1 | major behind |
| `html-to-text` | dep | `^9.0.3` | 9.0.3 | 10.0.1 | srv 4, ui 3, lib 2 | major behind |
| `htmlparser2` | dep | `^8.0.0` | 8.0.2 | 12.0.0 | ui 1, lib 1, srv 1 | major behind |
| `intercom-client` | dep | `^5.0.0` | 5.0.0 | 7.1.0 | srv 1 | major behind |
| `io-ts` | dep | `^2.2.19` | 2.2.19 | 2.2.22 | srv 1 |  |
| `jest` | dev | `^29.7.0` | 29.7.0 | 30.5.2 | none | major behind |
| `jest-environment-jsdom` | dev | `^29.7.0` | 29.7.0 | 30.5.2 | none | major behind |
| `jimp` | dep | `^2.0.0` | 2.0.0 | 2.3.0 | srv 1 |  |
| `js-tiktoken` | dep | `^1.0.20` | 1.0.20 | 1.0.21 | srv 1 |  |
| `jsdom` | dep | `^26.0.0` | 26.1.0 | 31.3.0 | srv 6, test 5, lib 1 | major behind |
| `json-stringify-deterministic` | dep | `^1.0.8` | 1.0.8 | 1.0.19 | ui 4, lib 4, srv 2 |  |
| `jsonwebtoken` | dep | `^9.0.3` | 9.0.3 | 9.0.3 | srv 6, sub 1 |  |
| `jss` | dep | `^10.10.0` | 10.10.0 | 10.10.0 | lib 2, ui 1 |  |
| `jszip` | dep | `^3.10.1` | 3.10.1 | 3.10.2 | srv 1, test 1 |  |
| `juice` | dep | `^7.0.0` | 7.0.0 | 12.2.8 | srv 1 | major behind |
| `katex` | dep | `^0.18.2` | 0.18.2 | 0.19.1 | ui 3 | major behind |
| `keycode` | dep | `^2.2.1` | 2.2.1 | 2.2.1 | vend 4, ui 1 |  |
| `lexical` | dep | `^0.44.0` | 0.44.0 | 0.54.0 | ui 212, vend 63, srv 21, test 16, app 1 | major behind |
| `linkedom` | dep | `^0.16.11` | 0.16.11 | 0.18.15 | srv 1 | major behind |
| `lodash` | dep | `^4.18.1` | 4.18.1 | 4.18.1 | srv 184, ui 114, app 97, lib 46, tool 8, vend 6, test 4 |  |
| `lolex` | dep | `^3.0.0` | 3.1.0 | 5.1.2 | test 1 | major behind |
| `lru-cache` | dep | `^5.1.1` | 5.1.1 | 11.6.0 | srv 4, lib 3, ui 1 | major behind |
| `mailgun.js` | dep | `^12.4.0` | 12.7.0 | 14.1.2 | srv 3 | major behind |
| `markdown-it` | dep | `^14.3.3` | 14.3.3 | 15.0.3 | lib 4, srv 4, test 2 | major behind |
| `markdown-it-container` | dep | `^2.0.0` | 2.0.0 | 4.0.0 | lib 1 | major behind |
| `markdown-it-footnote` | dep | `^3.0.1` | 3.0.2 | 4.0.0 | lib 1 | major behind |
| `markdown-it-sub` | dep | `^1.0.0` | 1.0.0 | 2.0.0 | lib 1 | major behind |
| `markdown-it-sup` | dep | `^1.0.0` | 1.0.0 | 2.0.0 | lib 1 | major behind |
| `mathjax-full` | dep | `^3.2.2` | 3.2.2 | 3.2.1 | srv 2 | deprecated |
| `md5` | dep | `^2.3.0` | 2.3.0 | 2.3.0 | srv 3, lib 1 |  |
| `moment` | dep | `^2.31.0` | 2.31.0 | 2.31.0 | ui 49, srv 37, lib 14, test 3, app 1 |  |
| `moment-timezone` | dep | `^0.5.46` | 0.5.46 | 0.6.6 | ui 2, lib 1, srv 1 | major behind |
| `mysql2` | dep | `^3.23.1` | 3.23.1 | 3.26.6 | srv 2 |  |
| `next` | dep | `^16.4.6` | 16.4.6 | 16.5.1 | app 133, srv 128, ui 28, lib 10, tool 3, test 3, vend 1 |  |
| `node-abort-controller` | dep | `^3.1.1` | 3.1.1 | 3.1.1 | test 2 | deprecated |
| `normalize-scroll-left` | dep | `^0.2.1` | 0.2.1 | 0.2.1 | vend 1 |  |
| `openai` | dep | `6.21.0` | 6.21.0 | 7.74.0 | srv 5 | major behind |
| `papaparse` | dep | `^5.2.0` | 5.2.0 | 5.7.1 | srv 4 |  |
| `path-to-regexp` | dep | `^6.3.0` | 6.3.0 | 9.0.1 | vend 1 | major behind |
| `pg-promise` | dep | `^12.0.0` | 12.1.3 | 12.9.0 | srv 6, tool 3, test 2 |  |
| `popper.js` | dep | `^1.16.1` | 1.16.1 | 1.16.1 | ui 21 | deprecated |
| `prismjs` | dep | `1.30.0` | 1.30.0 | 1.30.0 | ui 1 |  |
| `prop-types` | dep | `^15.8.1` | 15.8.1 | 15.8.1 | vend 14, ui 3, lib 1 |  |
| `qs` | dep | `6.16.1` | 6.16.1 | 6.17.2 | ui 32, lib 4 |  |
| `raf` | dep | `3.4.1` | 3.4.1 | 3.4.1 | lib 1 |  |
| `react` | dep | `^19.2.0` | 19.2.4 | 19.3.1 | ui 1764, vend 270, app 192, srv 38, lib 26, test 14, tool 2 |  |
| `react-arborist` | dep | `^3.12.0` | 3.12.0 | 5.3.0 | ui 1 | major behind |
| `react-autosuggest` | dep | `^9.4.0` | 9.4.3 | 10.1.0 | ui 1 | major behind |
| `react-confetti` | dep | `^6.2.2` | 6.2.2 | 6.4.0 | ui 1 |  |
| `react-copy-to-clipboard` | dep | `^5.1.0` | 5.1.0 | 5.1.1 | ui 5 |  |
| `react-datepicker` | dep | `^8.3.0` | 8.3.0 | 9.1.0 | ui 1 | major behind |
| `react-day-picker` | dep | `^9.13.0` | 9.13.0 | 10.0.3 | ui 1 | major behind |
| `react-dom` | dep | `^19.2.0` | 19.2.4 | 19.3.1 | ui 40, vend 9, test 2, srv 1 |  |
| `react-error-boundary` | dep | `^6.1.2` | 6.1.2 | 6.1.7 | ui 2, vend 1 |  |
| `react-event-listener` | dep | `^0.6.6` | 0.6.6 | 0.6.7 | vend 3 |  |
| `react-geosuggest` | dep | `^2.8.0` | 2.14.0 | 2.14.1 | ui 4 | deprecated |
| `react-globe.gl` | dep | `^2.37.0` | 2.37.0 | 2.38.0 | ui 1 |  |
| `react-helmet-async` | dep | `^2.0.5` | 2.0.5 | 3.2.0 | ui 2 | major behind |
| `react-instantsearch` | dep | `6.40.4` | 6.40.4 | 7.56.0 | ui 3 | major behind |
| `react-instantsearch-core` | dep | `6.40.4` | 6.40.4 | 7.56.0 | ui 12 | major behind |
| `react-instantsearch-dom` | dep | `6.40.4` | 6.40.4 | 6.40.4 | ui 21, lib 1 | deprecated |
| `react-jss` | dep | `10.10.0` | 10.10.0 | 10.10.0 | none |  |
| `react-map-gl` | dep | `5.2.13` | 5.2.13 | 8.1.3 | ui 6 | major behind |
| `react-popper` | dep | `^2.3.0` | 2.3.0 | 2.3.0 | ui 1 |  |
| `react-router` | dep | `^5.2.0` | 5.3.4 | 8.5.4 | vend 1 | major behind |
| `react-transition-group` | dep | `^4.4.5` | 4.4.5 | 4.4.5 | ui 4, vend 3 |  |
| `recharts` | dep | `^2.1.4` | 2.1.4 | 3.11.3 | ui 1 | deprecated, major behind |
| `recombee-api-client` | dep | `^4.1.5` | 4.1.5 | 6.3.0 | srv 1 | major behind |
| `recombee-js-api-client` | dep | `^4.1.5` | 4.1.5 | 6.2.1 | lib 1 | major behind |
| `regenerator-runtime` | dev | `^0.13.11` | 0.13.11 | 0.14.1 | test 2 | major behind |
| `rss` | dep | `^1.2.1` | 1.2.2 | 1.2.2 | srv 1 |  |
| `rxjs` | dep | `^7.8.0` | 7.8.2 | 7.8.2 | lib 1, test 1 |  |
| `sanitize-html` | dep | `^2.18.1` | 2.18.1 | 2.18.2 | lib 2, srv 1 |  |
| `shallowequal` | dep | `^1.1.0` | 1.1.0 | 1.1.0 | lib 1 |  |
| `simpl-schema` | dep | `^1.5.0` | 1.10.2 | 3.4.9 | lib 3 | major behind |
| `speakingurl` | dep | `^9.0.0` | 9.0.0 | 14.0.1 | lib 1, test 1 | major behind |
| `sql-formatter` | dev | `^15.3.1` | 15.3.1 | 15.10.0 | srv 1 |  |
| `stripe` | dep | `^17.4.0` | 17.4.0 | 23.3.0 | srv 1 | major behind |
| `ts-jest` | dev | `^27.0.7` | 27.0.7 | 29.4.15 | none | unused, major behind |
| `ts-loader` | dev | `^8.0.5` | 8.0.11 | 9.6.2 | none | unused, major behind |
| `ts-morph` | dev | `^25.0.1` | 25.0.1 | 28.0.0 | tool 8, srv 7 | major behind |
| `ts-node` | dev | `^10.9.2` | 10.9.2 | 10.9.2 | tool 1 |  |
| `tsconfig-paths` | dev | `^4.2.0` | 4.2.0 | 4.2.0 | none |  |
| `turndown` | dep | `^4.0.2` | 4.0.2 | 7.2.5 | sub 2, srv 1 | major behind |
| `twitter-api-v2` | dep | `^1.17.1` | 1.17.1 | 1.31.0 | srv 1 |  |
| `type-fest` | dep | `^1.1.1` | 1.1.1 | 6.0.3 | ui 2, test 1 | major behind |
| `typescript` | dep | `^5.9.3` | 5.9.3 | 7.0.2 | srv 4, sub 1 | major behind |
| `typescript-eslint-language-service` | dev | `^5.0.5` | 5.0.5 | 5.0.5 | none |  |
| `undici` | dep | `^7.30.2` | 7.30.2 | 8.14.1 | srv 2 | major behind |
| `universal-cookie` | dep | `^4.0.0` | 4.0.4 | 8.1.2 | vend 3, lib 2, ui 1 | major behind |
| `use-context-selector` | dep | `^2.0.0` | 2.0.0 | 2.0.0 | ui 2 |  |
| `uuid` | dep | `^14.0.3` | 14.0.3 | 14.0.3 | srv 2, lib 1 |  |
| `voyageai` | dep | `^0.0.8` | 0.0.8 | 0.6.1 | srv 1 | major behind |
| `warning` | dep | `^4.0.3` | 4.0.3 | 4.0.3 | vend 7 |  |
| `y-indexeddb` | dep | `^9.0.12` | 9.0.12 | 9.0.12 | ui 1 |  |
| `yjs` | dep | `^13.6.30` | 13.6.30 | 13.6.33 | vend 15, ui 6, srv 5, sub 4, lib 1, test 1, app 1 |  |
| `zod` | dep | `^4.3.6` | 4.6.7 | 4.6.7 | srv 42, app 8, lib 7, ui 6, tool 5 |  |
