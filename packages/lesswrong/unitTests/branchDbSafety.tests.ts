import { assertSafeBranchDbName, isSafeBranchDbName } from "../../../scripts/branchDbSafety";

describe("branchDb safe name validation", () => {
  it("accepts legitimate branch-derived database names", () => {
    const valid = [
      "dev_branch_main",
      "dev_branch_feature/JP-123_fix.v2",
      "dev_branch_release-2024.01",
      "eaforum_dev_replica",
    ];
    for (const name of valid) {
      expect(isSafeBranchDbName(name)).toBe(true);
      expect(() => assertSafeBranchDbName(name)).not.toThrow();
    }
  });

  it("rejects names carrying shell/SQL metacharacters (OS command injection, CWE-78)", () => {
    // Payloads modelled on the reproduced finding: a git branch legally named
    // like this previously broke out of `psql ... -c '<sql>'` and ran as a
    // separate shell command (e.g. `x';id;'` executed `id`).
    const malicious = [
      "dev_branch_x';id;'",
      "dev_branch_x';id>/tmp/PWNED;'",
      'dev_branch_x";DROP DATABASE postgres;--',
      "dev_branch_x`id`",
      "dev_branch_x$(id)",
      "dev_branch_x with spaces",
      "dev_branch_x\nid",
      "",
    ];
    for (const name of malicious) {
      expect(isSafeBranchDbName(name)).toBe(false);
      expect(() => assertSafeBranchDbName(name)).toThrow(/unsafe branch database name/);
    }
  });
});
