import { describe, expect, it } from "vitest";
import { codeRoutineChoice, codeRoutineMissing } from "./routine-choice";

const capabilities = (models: string[]) => ({
  models: models.map((id) => ({ id, label: id, efforts: ["low", "high"] })), defaultModel: null,
});
const device = { id: "mac", clis: ["claude", "codex"], capabilities: { claude: capabilities(["opus"]), codex: capabilities(["gpt"]) } } as never;
const preferences = { cli: "codex", models: { codex: { model: "gpt", effort: "high" } } } as never;

describe("codeRoutineChoice", () => {
  it("starts from what the person last used, in a worktree, catching up", () => {
    expect(codeRoutineChoice(device, preferences)).toEqual({
      cli: "codex", deviceId: "mac", model: "gpt", effort: "high", fastMode: false, worktree: true, catchUp: true,
    });
  });

  it("keeps on another computer what it also offers", () => {
    const kept = { cli: "claude", deviceId: "old", model: "opus", effort: "low", fastMode: true, worktree: false, catchUp: false } as const;
    expect(codeRoutineChoice(device, preferences, kept)).toEqual({ ...kept, deviceId: "mac" });
    // Without Claude Code there, the person's usual agent takes over.
    const codexOnly = { id: "pc", clis: ["codex"], capabilities: { codex: capabilities(["gpt"]) } } as never;
    expect(codeRoutineChoice(codexOnly, preferences, kept)).toMatchObject({ cli: "codex", deviceId: "pc", model: "gpt", worktree: false, catchUp: false });
  });
});

describe("a routine's account (MIN-1280)", () => {
  const WORK = "aaaaaaaaaaaa";
  const own = { ...device as object, accounts: { claude: [{ id: null, name: null }, { id: WORK, name: "Work" }] } } as never;
  const kept = { cli: "claude", deviceId: "mac", model: "opus", effort: "low", fastMode: false, worktree: true, catchUp: true, accountId: WORK } as const;

  it("is kept on its computer, and never carried to another one or another agent", () => {
    expect(codeRoutineChoice(own, preferences, kept)).toMatchObject({ cli: "claude", accountId: WORK });
    const elsewhere = { ...own as object, id: "pc", accounts: {} } as never;
    expect(codeRoutineChoice(elsewhere, preferences, kept).accountId ?? null).toBeNull();
  });
});

describe("codeRoutineMissing", () => {
  const settings = codeRoutineChoice(device, preferences);

  it("names the first thing left to choose", () => {
    expect(codeRoutineMissing(null, null)).toBe("machine");
    expect(codeRoutineMissing(settings, null)).toBe("machine");
    expect(codeRoutineMissing(settings, { clis: ["claude"], capabilities: {} } as never)).toBe("agent");
    expect(codeRoutineMissing(settings, device)).toBeNull();
  });
});
