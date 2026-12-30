import { describe, expect, it } from "vitest";

import { codeAccountsOf, declaredCodeAccounts, defaultCodeAccount, parseCodeAccountId, parseCodeAccountName, readyCodeClis } from "./accounts";

const WORK = "aaaaaaaaaaaa";
const OLD = "bbbbbbbbbbbb";
const work = { id: WORK, name: "Work", signedIn: true };
const old = { id: OLD, name: "Old", signedIn: false };

describe("the accounts of a coding agent (MIN-1280)", () => {
  it("takes an id for a folder name and a name for one line only", () => {
    expect(parseCodeAccountId(WORK)).toBe(WORK);
    for (const id of ["../../etc", "AAAAAAAAAAAA", `${WORK}/x`, `${WORK}\n`, "", null, 12]) expect(parseCodeAccountId(id)).toBeNull();
    expect(parseCodeAccountName("  Work\u001b[2J\nlaptop ")).toBe("Work [2J laptop");
    for (const name of ["", "   ", "\u0000", "x".repeat(41), null]) expect(parseCodeAccountName(name)).toBeNull();
  });

  it("declares the CLIs one account at least is ready for, and names the accounts beyond the main one", () => {
    expect(readyCodeClis([
      { cli: "claude", installed: true, signedIn: true, accounts: [work, old] },
      { cli: "codex", installed: true, signedIn: false, accounts: [{ ...work, id: OLD }] },
      { cli: "opencode", installed: true, signedIn: null },
    ])).toEqual({
      clis: ["claude", "codex", "opencode"],
      accounts: { claude: [{ id: null, name: null }, { id: WORK, name: "Work" }], codex: [{ id: OLD, name: "Work" }] },
    });
    expect(readyCodeClis([
      { cli: "claude", installed: true, signedIn: false, accounts: [old] },
      { cli: "codex", installed: false, signedIn: true, accounts: [work] },
    ])).toEqual({ clis: [], accounts: {} });
  });

  it("reads a machine that declares no accounts as having the main one", () => {
    const main = [{ id: null, name: null, signedIn: true }];
    expect(declaredCodeAccounts(undefined, "claude")).toEqual(main);
    expect(declaredCodeAccounts({ codex: [{ id: WORK, name: "Work" }] }, "claude")).toEqual(main);
    expect(declaredCodeAccounts({ claude: [{ id: WORK, name: "Work" }] }, "claude")).toEqual([work]);
  });

  it("starts with the account last used while the machine has it, else the first one signed in", () => {
    const accounts = codeAccountsOf({ cli: "claude", installed: true, signedIn: false, accounts: [old, work] });
    expect(defaultCodeAccount(accounts, OLD)).toBe(OLD);
    expect(defaultCodeAccount(accounts, "cccccccccccc")).toBe(WORK);
    expect(defaultCodeAccount(accounts, undefined)).toBe(WORK);
    expect(defaultCodeAccount(codeAccountsOf({ cli: "claude", installed: true, signedIn: true, accounts: [work] }), undefined)).toBeNull();
  });
});
