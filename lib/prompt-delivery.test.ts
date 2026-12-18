import { describe, expect, it } from "vitest";
import {
  buildAgentDeepLink,
  connectedAgentTargets,
  resolvePromptDelivery,
} from "@/lib/prompt-delivery";

describe("resolvePromptDelivery", () => {
  it("keeps long, copied prompts for an account without an MCP connection", () => {
    expect(resolvePromptDelivery({ agents: [], mobile: false }))
      .toEqual({ short: false, targets: [] });
  });

  it("shortens prompts as soon as any agent is connected, known or not", () => {
    expect(resolvePromptDelivery({ agents: [null], mobile: false }))
      .toEqual({ short: true, targets: [] });
  });

  it("offers every connected app that can open a prompt (MIN-1206)", () => {
    expect(resolvePromptDelivery({ agents: ["codex", "claude-desktop", "gemini"], mobile: false }))
      .toEqual({ short: true, targets: ["claude", "codex"] });
  });

  it("offers no app on mobile, where the apps do not exist, and still shortens", () => {
    expect(resolvePromptDelivery({ agents: ["claude"], mobile: true }))
      .toEqual({ short: true, targets: [] });
  });
});

describe("connectedAgentTargets", () => {
  it("lists each app once, whichever Claude client is connected", () => {
    expect(connectedAgentTargets(["cursor", "claude-desktop", "claude", null, "windsurf"]))
      .toEqual(["claude", "cursor"]);
  });
});

describe("buildAgentDeepLink", () => {
  const prompt = "Implement minddy issue MIN-42.\nÉtape 1 & 2 + « fin »";

  it.each([
    ["claude", "claude://code/new?q="],
    ["codex", "codex://new?prompt="],
    ["cursor", "cursor://anysphere.cursor-deeplink/prompt?text="],
  ] as const)("opens %s with the prompt intact", (target, prefix) => {
    const link = buildAgentDeepLink(target, prompt)!;
    expect(link.startsWith(prefix)).toBe(true);
    expect(decodeURIComponent(link.slice(prefix.length))).toBe(prompt);
  });

  it("encodes spaces as %20 and never leaves a separator in the prompt", () => {
    const link = buildAgentDeepLink("cursor", "a b&c=d+e")!;
    expect(link).toContain("a%20b%26c%3Dd%2Be");
  });

  it("refuses a prompt the app would truncate", () => {
    expect(buildAgentDeepLink("claude", "x".repeat(14_000))).not.toBeNull();
    expect(buildAgentDeepLink("claude", "x".repeat(14_001))).toBeNull();
  });

  it("measures Cursor's limit on the encoded link", () => {
    expect(buildAgentDeepLink("cursor", "x".repeat(7_000))).not.toBeNull();
    expect(buildAgentDeepLink("cursor", "é".repeat(2_000))).toBeNull();
  });

  it("has nothing to open for an empty prompt", () => {
    expect(buildAgentDeepLink("codex", "")).toBeNull();
  });
});
