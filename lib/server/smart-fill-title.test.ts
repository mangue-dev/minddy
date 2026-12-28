import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The Smart Fill title (MIN-798): what is kept of a model's answer, the
 * deterministic fallback a creation keeps when no model answers, and the
 * gates of the call. The model call itself is mocked.
 */

const { forcedToolCall, hasUsageBudget, resolveConfiguredModel, readProjectAiGuidance, readSmartFillText } = vi.hoisted(() => ({
  readSmartFillText: vi.fn(async (_scope: unknown, text: string | null): Promise<unknown> => ({ text, mentions: [] })),
  readProjectAiGuidance: vi.fn(),
  forcedToolCall: vi.fn(),
  hasUsageBudget: vi.fn(),
  resolveConfiguredModel: vi.fn(async () => ({ model: "test/model" })),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/feedback/forced-tool-call", () => ({ forcedToolCall }));
vi.mock("@/lib/server/usage", () => ({ hasUsageBudget }));
vi.mock("@/lib/server/model-config", () => ({ resolveConfiguredModel }));
vi.mock("@/lib/server/smart-fill", () => ({ MAX_DESCRIPTION_CHARS: 4000 }));
vi.mock("@/lib/server/ai-instructions", () => ({ readProjectAiGuidance }));
vi.mock("@/lib/server/smart-fill-mentions", async (original) => ({
  ...(await original<object>()),
  readSmartFillText,
}));

import {
  buildIssueTitlePrompt,
  cleanIssueTitle,
  fallbackIssueTitle,
  generateIssueTitle,
  MAX_GENERATED_TITLE_CHARS,
} from "./smart-fill-title";

describe("cleanIssueTitle", () => {
  it("removes what small models add around a title", () => {
    expect(cleanIssueTitle('  "Title: Export PDF fails on long reports."  ')).toBe(
      "Export PDF fails on long reports",
    );
    expect(cleanIssueTitle("« Titre — Le tableau perd l’ordre des colonnes »")).toBe(
      "Le tableau perd l’ordre des colonnes",
    );
  });

  it("never cuts an answer into a fragment (MIN-1038)", () => {
    // The answer behind MIN-1035: 14 words, the colon among them, kept whole.
    const title = "Bases de données : items affichés sans filtres pendant le chargement de la vue";
    expect(cleanIssueTitle(title)).toBe(title);
    // Past the prompt's budget but still a title: kept as written.
    const longish = "The board loses the order of its columns after a card is dragged on a phone in landscape";
    expect(longish.length).toBeGreaterThan(MAX_GENERATED_TITLE_CHARS);
    expect(cleanIssueTitle(longish)).toBe(longish);
    // A paragraph is no title: refused, so the caller falls back to the description.
    expect(cleanIssueTitle(`${longish}, then again after a reload, and only when the board has more than ten columns`)).toBeNull();
  });

  it("returns null when nothing remains", () => {
    expect(cleanIssueTitle(' "" . ')).toBeNull();
  });
});

describe("fallbackIssueTitle", () => {
  it("keeps the first line of text without its Markdown", () => {
    expect(
      fallbackIssueTitle("![shot](https://x/y.png)\n\n## **Login** fails for [@Camille](mention:user/1)\nMore."),
    ).toBe("Login fails for @Camille");
    expect(fallbackIssueTitle("- [ ] Rename the `sync` job\n")).toBe("Rename the sync job");
  });

  it("closes a first line cut to fit a board row with an ellipsis", () => {
    const title = fallbackIssueTitle(
      "On databases, while they load, the items first show without the view's filters, then the filters apply.",
    )!;
    expect(title.length).toBeLessThanOrEqual(MAX_GENERATED_TITLE_CHARS);
    expect(title).toBe("On databases, while they load, the items first show without the view's…");
  });

  it("stays fast on a description crafted against its link patterns", () => {
    const started = performance.now();
    const title = fallbackIssueTitle("![".repeat(30_000))!;
    expect(title.startsWith("![![")).toBe(true);
    expect(title.endsWith("…")).toBe(true);
    expect(title.length).toBeLessThanOrEqual(MAX_GENERATED_TITLE_CHARS);
    fallbackIssueTitle("![](".repeat(20_000));
    expect(performance.now() - started).toBeLessThan(1_000);
  });

  it("gives no title to a description without text", () => {
    expect(fallbackIssueTitle(null)).toBeNull();
    expect(fallbackIssueTitle("   \n![only](https://x/y.png)\n")).toBeNull();
  });
});

describe("buildIssueTitlePrompt", () => {
  it("asks to keep the current title on a re-evaluation", () => {
    expect(buildIssueTitlePrompt("Minddy", null)).not.toContain("UNCHANGED");
    expect(buildIssueTitlePrompt("Minddy", "Export PDF fails")).toContain('"Export PDF fails"');
  });

  it("follows the description's language unless the project sets a working language (MIN-988)", () => {
    const follow = buildIssueTitlePrompt("Minddy", null);
    expect(follow).toContain("Write it in the SAME language as the description.");
    expect(buildIssueTitlePrompt("Minddy", null, { language: null })).toBe(follow);
    const english = buildIssueTitlePrompt("Minddy", null, { language: "en" });
    expect(english).toContain("Write it in English, whatever language the description is written in.");
    expect(english).not.toContain("SAME language as the description");
  });

  it("carries the owner's title instruction as fenced data, after the rules (MIN-988)", () => {
    const prompt = buildIssueTitlePrompt("Minddy", null, {
      language: null,
      instruction: "Start with the screen concerned",
    });
    expect(prompt.indexOf("You MUST call set_issue_title")).toBeLessThan(prompt.indexOf("<project_instructions>"));
    expect(prompt).toContain("Start with the screen concerned");
    expect(buildIssueTitlePrompt("Minddy", null)).not.toContain("project_instructions");
  });
});

describe("generateIssueTitle", () => {
  const input = {
    projectId: "project-1",
    projectName: "Minddy",
    billToUserId: "user-1",
    description: "When I export a long report to PDF, the last pages are blank.",
  };

  beforeEach(() => {
    forcedToolCall.mockReset();
    hasUsageBudget.mockReset().mockResolvedValue(true);
    readProjectAiGuidance.mockReset().mockResolvedValue({ language: null, instructions: {} });
  });

  it("titles a mention by its name, from this project's records only (MIN-1350)", async () => {
    readSmartFillText.mockResolvedValueOnce({
      text: "Do what @Billing spec says.",
      mentions: [{ type: "page", label: "Billing spec", content: "Invoices are sent monthly." }],
    });
    forcedToolCall.mockResolvedValue({ title: "Send invoices monthly" });
    await generateIssueTitle({ ...input, description: "Do what [@](mention:page/spec) says." });
    expect(readSmartFillText).toHaveBeenLastCalledWith(
      { userId: "user-1", projectId: "project-1", withinProject: true }, "Do what [@](mention:page/spec) says.");
    const message = forcedToolCall.mock.calls[0]?.[2] as string;
    expect(message).toContain("Do what @Billing spec says.");
    expect(message).toContain("Invoices are sent monthly.");
    expect(message).not.toContain("mention:page");
  });

  it("writes in the project's working language and follows its title instruction (MIN-988)", async () => {
    readProjectAiGuidance.mockResolvedValue({
      language: "en",
      instructions: { title: "Start with the screen concerned", properties: "Not for titles" },
    });
    forcedToolCall.mockResolvedValue({ title: "Board: columns lose their order" });
    await generateIssueTitle({ ...input, description: "Les colonnes du tableau perdent leur ordre." });
    expect(readProjectAiGuidance).toHaveBeenCalledWith("project-1");
    const prompt = forcedToolCall.mock.calls[0]?.[1] as string;
    expect(prompt).toContain("Write it in English");
    expect(prompt).toContain("Start with the screen concerned");
    expect(prompt).not.toContain("Not for titles");
  });

  it("bills the Smart Fill payer on the admin-set title model and cleans the answer", async () => {
    forcedToolCall.mockResolvedValue({ title: "PDF export leaves the last pages blank." });
    await expect(generateIssueTitle(input)).resolves.toBe("PDF export leaves the last pages blank");
    expect(resolveConfiguredModel).toHaveBeenCalledWith("smart_fill_title_model");
    expect(hasUsageBudget).toHaveBeenCalledWith("user-1", "automations", "smart_fill_title_model");
    expect(forcedToolCall.mock.calls[0]?.[5]).toMatchObject({
      record: { feature: "smart_fill", billTo: { userId: "user-1" }, projectId: "project-1" },
    });
  });

  it("calls no model without a description or a budget", async () => {
    await expect(generateIssueTitle({ ...input, description: "  " })).resolves.toBeNull();
    hasUsageBudget.mockResolvedValue(false);
    await expect(generateIssueTitle(input)).resolves.toBeNull();
    expect(forcedToolCall).not.toHaveBeenCalled();
  });

  it("degrades to null on a missing or thrown answer", async () => {
    forcedToolCall.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error("boom"));
    await expect(generateIssueTitle(input)).resolves.toBeNull();
    await expect(generateIssueTitle(input)).resolves.toBeNull();
  });
});
