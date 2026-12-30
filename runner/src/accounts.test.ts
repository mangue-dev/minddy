import { describe, expect, it } from "vitest";

import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { accountLines, findAccount, parseAccountArguments } from "./accounts";

const work = { cli: "claude" as const, id: "aaaaaaaaaaaa", name: "Work" };

describe("the runner's accounts (MIN-1280)", () => {
  it("reads the CLI and a name of several words", () => {
    expect(parseAccountArguments(["Claude", "Work", "laptop"])).toEqual({ cli: "claude", name: "Work laptop" });
    for (const args of [[], ["claude"], ["claude", " "], ["opencode", "Work"]]) expect(() => parseAccountArguments(args)).toThrow("Usage");
  });

  it("finds an account by its name or id, and guesses between none", () => {
    expect(findAccount([work], "work")).toBe(work);
    expect(findAccount([work], work.id)).toBe(work);
    expect(findAccount([work], "home")).toBeNull();
    expect(() => findAccount([work, { ...work, id: "bbbbbbbbbbbb" }], "Work")).toThrow("bbbbbbbbbbbb");
  });

  it("tells how to sign in the accounts that are not", () => {
    const status = { cli: "claude", installed: true, signedIn: true, accounts: [
      { id: work.id, name: "Work", signedIn: true, email: "work@example.test" }, { id: "bbbbbbbbbbbb", name: "My own", signedIn: false },
    ] } as unknown as CodeCliStatus;
    expect(accountLines([status])).toEqual([
      'Claude Code, account "Work" (work@example.test): signed in.',
      'Claude Code, account "My own": not signed in. Run: minddy-runner account login claude "My own"',
    ]);
  });
});
