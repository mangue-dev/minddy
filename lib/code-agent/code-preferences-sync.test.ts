import { describe, expect, it } from "vitest";
import type { CodePreferences } from "./cli-preference";
import { stepFromAccount, stepFromDevice } from "./code-preferences-sync";

const none: CodePreferences = { cli: null, models: {}, permission: null, worktree: null };
const claude: CodePreferences = { cli: "claude", models: { claude: { model: "opus", effort: "high" } }, permission: "auto", worktree: null };
const codex: CodePreferences = { cli: "codex", models: {}, permission: "ask", worktree: null };

describe("code agent picks on the account", () => {
  it("brings the account's picks to a computer at sign-in", () => {
    expect(stepFromAccount(undefined, claude, none)).toEqual({ seen: claude, apply: claude, push: null });
    expect(stepFromAccount(undefined, claude, { ...claude })).toEqual({ seen: claude, apply: null, push: null });
  });

  it("gives an account without picks those of the computer, once", () => {
    expect(stepFromAccount(undefined, null, claude)).toEqual({ seen: claude, apply: null, push: claude });
    expect(stepFromAccount(undefined, none, none)).toEqual({ seen: null, apply: null, push: null });
  });

  it("keeps a pick made here when a copy of the account only repeats what was seen", () => {
    // The account still says `claude`, as last seen, while this computer moved to `codex`.
    expect(stepFromAccount(claude, claude, codex)).toEqual({ seen: claude, apply: null, push: null });
  });

  it("follows a pick made on another computer", () => {
    expect(stepFromAccount(claude, codex, claude)).toEqual({ seen: codex, apply: codex, push: null });
  });

  it("writes a pick made here to the account, and only a real change", () => {
    expect(stepFromDevice(claude, codex)).toEqual({ seen: codex, apply: null, push: codex });
    expect(stepFromDevice(claude, { ...claude })).toEqual({ seen: claude, apply: null, push: null });
    expect(stepFromDevice(claude, none)).toEqual({ seen: claude, apply: null, push: null });
  });
});
