// Branch-derived database names are interpolated into SQL identifiers and
// passed to psql. A git branch name (and lines read back from .branchdbcache)
// are attacker-influenceable and may legally contain quotes, semicolons and
// other shell/SQL metacharacters, so they must be validated against a strict
// allow-list before use rather than trusted. See scripts/branchDb.ts.
export const SAFE_BRANCH_DB_NAME = /^[A-Za-z0-9._/-]+$/;

export const isSafeBranchDbName = (name: string): boolean =>
  SAFE_BRANCH_DB_NAME.test(name);

export const assertSafeBranchDbName = (name: string): void => {
  if (!isSafeBranchDbName(name)) {
    throw new Error(`Refusing to use unsafe branch database name: '${name}'`);
  }
};
