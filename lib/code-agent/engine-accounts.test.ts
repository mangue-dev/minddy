import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { CODE_ACCOUNTS_MAX } from "./accounts";
import { addCodeAccount, codeAccountEnv, codeAccountFolder, deleteCodeAccount, listCodeAccounts, renameCodeAccount } from "./engine/accounts";

let root: string;
let data: string;
let claude: string;
let codex: string;
let env: NodeJS.ProcessEnv;

beforeEach(() => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), "minddy-code-accounts-")));
  data = path.join(root, "data");
  claude = path.join(root, "claude");
  codex = path.join(root, "codex");
  for (const folder of [data, claude, codex]) mkdirSync(folder);
  env = { CLAUDE_CONFIG_DIR: claude, CODEX_HOME: codex } as unknown as NodeJS.ProcessEnv;
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("the account folders of a machine (MIN-1280)", () => {
  it("adds, names and lists the accounts of each CLI", () => {
    const work = addCodeAccount(data, "claude", " Work ")!;
    const other = addCodeAccount(data, "codex", "Work")!;
    expect(listCodeAccounts(data, "claude")).toEqual([{ cli: "claude", id: work.id, name: "Work" }]);
    expect(renameCodeAccount(data, "claude", work.id, "Client")).toBe(true);
    expect(renameCodeAccount(data, "claude", other.id, "Client")).toBe(false);
    expect(renameCodeAccount(data, "claude", work.id, " ")).toBe(false);
    expect(listCodeAccounts(data, "claude")[0]?.name).toBe("Client");
    expect(listCodeAccounts(data, "codex")[0]?.name).toBe("Work");
    expect(addCodeAccount(data, "opencode", "Work")).toBeNull();
    expect(statSync(path.join(data, "code-accounts", `claude-${work.id}`)).mode & 0o777).toBe(0o700);
    for (let count = 1; count < CODE_ACCOUNTS_MAX; count += 1) expect(addCodeAccount(data, "claude", `Account ${count}`)).not.toBeNull();
    expect(addCodeAccount(data, "claude", "One more")).toBeNull();
  });

  it("never takes a list it cannot read for an empty one", () => {
    writeFileSync(path.join(data, "code-accounts.json"), "{ half");
    expect(listCodeAccounts(data, "claude")).toEqual([]);
    expect(() => addCodeAccount(data, "claude", "Work")).toThrow();
    expect(readFileSync(path.join(data, "code-accounts.json"), "utf8")).toBe("{ half");
  });

  it("shares the person's settings and conversations with an account, never their sign-in", async () => {
    writeFileSync(path.join(claude, "settings.json"), "{}");
    writeFileSync(path.join(claude, ".credentials.json"), "secret");
    writeFileSync(path.join(claude, ".claude.json"), JSON.stringify({ userID: "main", mcpServers: { docs: {} } }));
    const { id } = addCodeAccount(data, "claude", "Work")!;
    const folder = (await codeAccountFolder(data, "claude", id, env))!;
    expect(readdirSync(folder).sort()).toEqual([".claude.json", "file-history", "plans", "plugins", "projects", "settings.json"]);
    expect(JSON.parse(readFileSync(path.join(folder, ".claude.json"), "utf8"))).toEqual({ mcpServers: { docs: {} }, projects: {} });
    writeFileSync(path.join(folder, "projects", "transcript.jsonl"), "said");
    expect(readFileSync(path.join(claude, "projects", "transcript.jsonl"), "utf8")).toBe("said");

    // A setting that goes, one that comes, and a file the account made its own.
    rmSync(path.join(claude, "settings.json"));
    writeFileSync(path.join(claude, "CLAUDE.md"), "main");
    writeFileSync(path.join(folder, "keybindings.json"), "own");
    writeFileSync(path.join(claude, "keybindings.json"), "main");
    await codeAccountFolder(data, "claude", id, env);
    expect(lstatSync(path.join(folder, "settings.json"), { throwIfNoEntry: false })).toBeUndefined();
    expect(readFileSync(path.join(folder, "CLAUDE.md"), "utf8")).toBe("main");
    expect(readFileSync(path.join(folder, "keybindings.json"), "utf8")).toBe("own");
  });

  it("keeps a Codex account's sign-in apart", async () => {
    writeFileSync(path.join(codex, "auth.json"), "secret");
    writeFileSync(path.join(codex, "config.toml"), "model = 'x'");
    const { id } = addCodeAccount(data, "codex", "Work")!;
    const folder = (await codeAccountFolder(data, "codex", id, env))!;
    expect(existsSync(path.join(folder, "auth.json"))).toBe(false);
    expect(readFileSync(path.join(folder, "config.toml"), "utf8")).toBe("model = 'x'");
  });

  it("opens no folder for an account it does not know", async () => {
    const { id } = addCodeAccount(data, "claude", "Work")!;
    expect(await codeAccountFolder(data, "codex", id, env)).toBeNull();
    expect(await codeAccountFolder(data, "claude", "../../claude", env)).toBeNull();
    expect(await codeAccountFolder(data, "opencode", id, env)).toBeNull();
  });

  it("deletes the account and leaves what it shares", async () => {
    const { id } = addCodeAccount(data, "claude", "Work")!;
    const folder = (await codeAccountFolder(data, "claude", id, env))!;
    writeFileSync(path.join(claude, "projects", "transcript.jsonl"), "said");
    expect(deleteCodeAccount(data, "codex", id)).toBe(false);
    expect(deleteCodeAccount(data, "claude", id)).toBe(true);
    expect(existsSync(folder)).toBe(false);
    expect(listCodeAccounts(data, "claude")).toEqual([]);
    expect(readFileSync(path.join(claude, "projects", "transcript.jsonl"), "utf8")).toBe("said");
  });

  it("runs the CLI with the account's sign-in alone, and changes nothing for the main one", () => {
    expect(codeAccountEnv("claude", null, env)).toEqual({});
    expect(codeAccountEnv("opencode", "/data/x", env)).toEqual({});
    const claudeEnv = codeAccountEnv("claude", "/data/x", env);
    expect(claudeEnv.CLAUDE_CONFIG_DIR).toBe("/data/x");
    // Present and undefined: the child does not inherit it.
    expect(claudeEnv).toHaveProperty("ANTHROPIC_API_KEY", undefined);
    expect(claudeEnv).toHaveProperty("CLAUDE_CODE_OAUTH_TOKEN", undefined);
    expect(codeAccountEnv("codex", "/data/y", env)).toMatchObject({ CODEX_HOME: "/data/y", CODEX_SQLITE_HOME: codex });
  });
});
