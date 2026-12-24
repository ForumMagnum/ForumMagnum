/**
 * Functions for setting up a script which connects to the database and shares
 * code with the webserver, but which is not in fact a webserver.
 */

import { existsSync } from "node:fs";
import { basename } from "node:path";

// @ts-ignore This is a javascript file without a .d.ts
import { getDatabaseConfig } from "./startup/buildUtil";

export const initGlobals = (isProd: boolean, globalOverrides?: Record<string, unknown>) => {
  Object.assign(global, {
    bundleIsServer: true,
    bundleIsTest: false,
    bundleIsIntegrationTest: false,
    bundleIsCodegen: false,
    bundleIsE2E: false,
    bundleIsProduction: isProd,
    bundleIsMigrations: true,
    defaultSiteAbsoluteUrl: "",
    serverPort: 5001,
    buildProcessPid: -1,
    enableVite: false,
    ...globalOverrides,
  });
}

/**
 * Next's bundler turns an imported SVG into an object with its URL. Scripts run
 * in plain Node, which would otherwise try to parse the SVG as Javascript.
 */
export const registerSvgImports = () => {
  require.extensions['.svg'] = (module, filename) => {
    module.exports = { src: `/${basename(filename)}` };
  };
}

const forumTypes = ["lw", "ea", "af"] as const;
export type ForumType = typeof forumTypes[number];
const environmentTypes = ["dev", "local", "staging", "prod", "xpost", "test"] as const;
export type EnvironmentType = typeof environmentTypes[number];

const getCredentialsBase = (forumType: ForumType): string => {
  const memorizedBases: Record<ForumType, string> = {
    lw: "..",
    af: "..",
    ea: "..",
  };
  return process.env.GITHUB_WORKSPACE ?? memorizedBases[forumType];
}

const credentialsPath = (forumType: ForumType) => {
  const base = getCredentialsBase(forumType);
  const memorizedRepoNames: Record<ForumType, string> = {
    lw: '/LessWrong-Credentials',
    af: '/LessWrong-Credentials',
    ea: '/ForumCredentials',
  };
  const repoName = memorizedRepoNames[forumType];
  return `${base}${repoName}`;
}

export const detectForumType = (): ForumType | null => {
  for (const forumType of forumTypes) {
    if (existsSync(credentialsPath(forumType))) {
      return forumType;
    }
  }
  return null;
}

export const getSettingsFilePath = (fileName: string, forumType: ForumType) => {
  return `${credentialsPath(forumType)}/${fileName}`;
}

type DatabaseConfig = {
  postgresUrl?: string,
  sshTunnelCommand?: string[],
}

export const getDatabaseConfigFromModeAndForumType = (mode: EnvironmentType, forumType: ForumType): DatabaseConfig => {
  if (!mode) {
    return {};
  }

  // This is used for github actions that need to be able to run a server instance/repl that depends on a forum-type,
  // but which doesn't otherwise need valid/complete instance settings (such as the codegen check).
  if (mode === 'test') {
    mode = 'dev';
  }

  const memorizedConfigPaths: Record<ForumType, {db?: string, noSshTunnel?: boolean, postgresUrlFile?: string}> = {
    lw: {
      db: `${credentialsPath(forumType)}/connectionConfigs/${mode}.json`,
      noSshTunnel: true, //workaround for a timing issue
    },
    af: {
      db: `${credentialsPath(forumType)}/connectionConfigs/${mode}.json`,
      noSshTunnel: true, //workaround for a timing issue
    },
    ea: {
      postgresUrlFile: `${credentialsPath(forumType)}/${mode}-pg-conn.txt`,
    },
  };
  const configPath = memorizedConfigPaths[forumType];
  return getDatabaseConfig(configPath) as DatabaseConfig;
};

export const getSettingsFileName = (mode: string, forumType: ForumType) => {
  if (!mode) {
    // With the state of the code when this comment was written, this indicates
    // an error condition, but it will be handled later, around L60
    return '';
  }
  if (forumType === 'lw') {
    if (mode === 'prod') {
      return 'settings-production-lesswrong.json';
    } else if (mode === 'local') {
      return 'settings-local-dev-localdb.json'
    } else if (mode === 'test') {
      return 'settings-test.json'
    } else {
      return 'settings-local-dev-devdb.json'
    }
  }
  return `settings-${mode}.json`;
};



export const normalizeEnvironmentType = (t: string): string => {
  if (t === "development") {
    return "dev";
  } else if (t === "production") {
    return "prod";
  } else {
    return t;
  }
}

export const isForumType = (t: string): t is ForumType =>
  forumTypes.includes(t as ForumType)
export const isEnvironmentType = (t: string): t is EnvironmentType =>
  environmentTypes.includes(t as EnvironmentType);
export const isCodegen = (t: string): t is 'codegen' =>
  t === 'codegen';
