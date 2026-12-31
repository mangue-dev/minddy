import { describe, expect, it } from "vitest";

import { codeAccountsOf, codeAgentName, declaredCodeAccounts, declaredCodeCapabilities, defaultCodeAccount, isAgentForMembers, parseCodeAccountId, parseCodeAccountName, readyCodeClis } from "./accounts";
import type { CodeAgentCapabilities } from "./capabilities";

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

  it("has no main account for the agents a person adds, and calls each by its name (MIN-1281)", () => {
    const status = { cli: "acp" as const, installed: true, signedIn: null, accounts: [{ ...work, signedIn: null }, old] };
    expect(codeAccountsOf(status).map(({ id }) => id)).toEqual([WORK, OLD]);
    expect(readyCodeClis([status])).toEqual({ clis: ["acp"], accounts: { acp: [{ id: WORK, name: "Work" }] } });
    expect(readyCodeClis([{ cli: "acp", installed: true, signedIn: null }])).toEqual({ clis: [], accounts: {} });
    expect(declaredCodeAccounts(undefined, "acp")).toEqual([]);
    expect(codeAgentName("acp", [work], WORK)).toBe("Work");
    expect(codeAgentName("acp", [work], OLD)).toBe("ACP");
    expect(codeAgentName("claude", [work], WORK)).toBe("Claude Code");
  });

  it("opens an agent that speaks ACP to the members once its owner shared it (MIN-1281)", () => {
    const status = { cli: "kimi" as const, installed: true, signedIn: true };
    expect(readyCodeClis([status]).accounts).toEqual({});
    const { accounts } = readyCodeClis([{ ...status, shared: true }]);
    expect(accounts).toEqual({ kimi: [{ id: null, name: null, shared: true }] });
    expect(isAgentForMembers(accounts, "kimi", null)).toBe(true);
    for (const cli of ["antigravity", "copilot", "acp", "opencode"] as const) expect(isAgentForMembers(accounts, cli, null)).toBe(false);
    // A machine that says nothing of it shares its first CLIs only.
    expect(isAgentForMembers(undefined, "kimi", null)).toBe(false);
    expect(isAgentForMembers(undefined, "claude", null)).toBe(true);
    expect(isAgentForMembers({ claude: [{ id: WORK, name: "Work" }] }, "claude", WORK)).toBe(false);
  });

  it("does not lend the models of one added agent to another (MIN-1281)", () => {
    const capabilities = { models: [{ id: "one", label: "One", efforts: [] }], defaultModel: "one", permissionModes: [{ id: "auto", kind: "auto" }] } as unknown as CodeAgentCapabilities;
    const device = { capabilities: { acp: capabilities, claude: capabilities }, accounts: { acp: [{ id: WORK, name: "Work" }, { id: OLD, name: "Old" }] } };
    expect(declaredCodeCapabilities(device, "acp", WORK)).toBe(capabilities);
    expect(declaredCodeCapabilities(device, "acp", OLD)).toEqual({ ...capabilities, models: [], defaultModel: null });
    expect(declaredCodeCapabilities(device, "claude", OLD)).toBe(capabilities);
    expect(declaredCodeCapabilities(null, "acp", WORK)).toBeNull();
  });
});
