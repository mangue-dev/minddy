// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { useBuildActions, type BuildActions, type BuildOptions } from "./build-actions";

const h = vi.hoisted(() => ({
  short: true,
  targets: [] as string[],
  deliver: vi.fn(),
  announce: vi.fn(),
  machines: [] as { id: string; name: string | null; platform: string; icon: null }[],
  localId: null as string | null,
}));
vi.mock("@/lib/code-agent/use-code-machine-choice", () => ({
  useCodeAgentMachines: () => ({ available: h.machines.length > 0, machines: h.machines, localId: h.localId }),
}));
vi.mock("@/lib/prompt-delivery-context", () => ({
  usePromptDelivery: () => ({ short: h.short, targets: h.targets, deliver: h.deliver }),
  usePromptAnnouncement: () => h.announce,
}));
// The dialog's dictation button pulls in the AI availability client.
vi.mock("./custom-prompt-dialog", () => ({ CustomPromptDialog: () => null }));
vi.mock("@/components/mcp-agent-logo", () => ({ McpAgentLogo: () => null }));

let root: Root;
let current: BuildActions;
function Probe(props: BuildOptions) {
  current = useBuildActions(props);
  return null;
}
async function mount(props: Partial<BuildOptions> = {}) {
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
      <Probe prompt={(kind, { short }) => `${kind}:${short ? "short" : "long"}`} agent={null} {...props} />
    </NextIntlClientProvider>,
  ));
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.short = false;
  h.targets = [];
  h.deliver.mockReset().mockResolvedValue({ sent: null });
  h.announce.mockReset();
  h.machines = [];
  h.localId = null;
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

describe("useBuildActions", () => {
  it("offers the agent, then each connected app, then the clipboard", async () => {
    h.targets = ["claude", "cursor"];
    await mount({ agent: vi.fn() });
    expect(current.entries.map((entry) => entry.id)).toEqual(["agent", "app-claude", "app-cursor", "copy"]);
    expect(current.primary).toMatchObject({ id: "agent", label: messages.PromptDelivery.launchAgent });
    expect(current.label).toBe(messages.CodeAgent.build);
    expect(current.menuActions.some((action) => action.separatorBefore)).toBe(false);
  });

  it("shows ⇧A and ⇧P on what they run, where the record answers them", async () => {
    h.targets = ["claude"];
    const shown = () => current.menuActions.map((action) => action.shortcut);
    await mount({ agent: vi.fn(), shortcuts: true });
    expect(shown()).toEqual(["⇧A", "⇧P", undefined]);
    await mount({ agent: vi.fn() });
    expect(shown()).toEqual([undefined, undefined, undefined]);
  });

  it("shows the keys on the kind they run, not on the destination that holds it", async () => {
    await mount({ agent: vi.fn(), shortcuts: true, kinds: ["plan", "implement", "custom"], primaryKind: "implement" });
    expect(current.menuActions.map((action) => action.shortcut)).toEqual([undefined, undefined]);
    expect(current.menuActions.map((action) => action.children?.map((child) => child.shortcut))).toEqual([
      [undefined, "⇧A", undefined],
      [undefined, "⇧P", undefined],
    ]);
  });

  it("copies alone without the agent or a connected app", async () => {
    await mount();
    expect(current.entries.map((entry) => entry.id)).toEqual(["copy"]);
    // The button keeps its name: it opens the menu, whatever is in it.
    expect(current.label).toBe(messages.CodeAgent.build);
  });

  it("hands the agent a short prompt, since it reads the record through minddy", async () => {
    const agent = vi.fn();
    const onDelivered = vi.fn();
    await mount({ agent, onDelivered });
    await act(async () => current.run({ kind: "agent" }, "plan"));
    expect(agent).toHaveBeenCalledExactlyOnceWith("plan:short", "plan");
    expect(h.deliver).not.toHaveBeenCalled();
    expect(onDelivered).toHaveBeenCalledWith("plan", { kind: "agent" });
  });

  it("opens an app with the prompt the account's connections call for, and announces it", async () => {
    h.targets = ["codex"];
    h.deliver.mockResolvedValue({ sent: "codex" });
    await mount({ copiedMessage: () => "Copied." });
    await act(async () => current.run({ kind: "app", target: "codex" }));
    expect(h.deliver).toHaveBeenCalledExactlyOnceWith("implement:long", "codex");
    expect(h.announce).toHaveBeenCalledWith({ sent: "codex" }, "Copied.", 0);
  });

  it("delivers nothing when there is no prompt to build from", async () => {
    const onDelivered = vi.fn();
    await mount({ prompt: () => null, onDelivered });
    await act(async () => current.run({ kind: "copy" }));
    expect(h.deliver).not.toHaveBeenCalled();
    expect(onDelivered).not.toHaveBeenCalled();
  });

  it("asks for the instructions before a custom prompt", async () => {
    await mount({ kinds: ["implement", "custom"] });
    expect(current.dialogOpen).toBe(false);
    await act(async () => current.run({ kind: "copy" }, "custom"));
    expect(current.dialogOpen).toBe(true);
    expect(h.deliver).not.toHaveBeenCalled();
  });

  it("offers a pull request's review and custom prompts, and its fix first while it fails (MIN-1206)", async () => {
    await mount({ agent: vi.fn(), kinds: ["fix", "review", "custom"], primaryKind: "fix" });
    expect(current.kindEntries?.map((kind) => kind.label)).toEqual([
      messages.PullRequests.cardFix, messages.PromptDelivery.actionReviewPullRequest, messages.IssueUI.actionCustomPrompt,
    ]);
    await act(async () => current.run(current.primary.destination));
    expect(current.primaryKind).toBe("fix");
  });

  it("opens the agent's composer empty for a custom prompt when it takes the instructions", async () => {
    const agent = vi.fn();
    await mount({ agent, kinds: ["review", "custom"], primaryKind: "review", customInAgent: true });
    await act(async () => current.run({ kind: "agent" }, "custom"));
    expect(agent).toHaveBeenCalledExactlyOnceWith("", "custom");
    expect(current.dialogOpen).toBe(false);
    // Elsewhere, the instructions are still asked for first.
    await act(async () => current.run({ kind: "copy" }, "custom"));
    expect(current.dialogOpen).toBe(true);
    expect(h.deliver).not.toHaveBeenCalled();
  });

  it("offers the agent once per computer online, this one first, and hands over the one picked (MIN-1212)", async () => {
    h.machines = [
      { id: "here", name: "Studio", platform: "darwin", icon: null },
      { id: "vps", name: "VPS", platform: "linux", icon: null },
    ];
    h.localId = "here";
    const agent = vi.fn();
    await mount({ agent });
    expect(current.entries.map((entry) => entry.id)).toEqual(["agent-here", "agent-vps", "copy"]);
    expect(current.entries[0].label).toBe("Launch the agent on Studio (this computer)");
    expect(current.entries[1].label).toBe("Launch the agent on VPS");
    await act(async () => current.run(current.entries[1].destination, "plan"));
    expect(agent).toHaveBeenCalledExactlyOnceWith("plan:short", "plan", "vps");
  });
});
