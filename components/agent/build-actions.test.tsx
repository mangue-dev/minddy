// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { CodeLaunchChoice, CodeLaunchRequest } from "@/lib/code-launch-context";
import { useBuildActions, type BuildActions, type BuildAgent, type BuildOptions } from "./build-actions";

const h = vi.hoisted(() => ({
  short: true,
  targets: [] as string[],
  deliver: vi.fn(),
  announce: vi.fn(),
  request: vi.fn<(request: CodeLaunchRequest) => void>(),
}));
vi.mock("@/lib/code-launch-context", () => ({ useRequestCodeLaunch: () => h.request }));
vi.mock("@/lib/prompt-delivery-context", () => ({
  usePromptDelivery: () => ({ short: h.short, targets: h.targets, deliver: h.deliver }),
  usePromptAnnouncement: () => h.announce,
}));
// The dialog's dictation button pulls in the AI availability client.
vi.mock("./custom-prompt-dialog", () => ({ CustomPromptDialog: () => null }));
vi.mock("@/components/mcp-agent-logo", () => ({ McpAgentLogo: () => null }));

const start = vi.fn<BuildAgent["start"]>();
const agent: BuildAgent = { target: { projectId: "p1", origin: "issue", subject: "MIN-42 Dark theme" }, start };
/** The launch dialog, confirmed with these choices. */
const confirm = (choice: Partial<CodeLaunchChoice> = {}) => act(async () => h.request.mock.lastCall![0].launch({
  projectId: "p1", withoutFolder: false, instructions: "", ...choice,
}));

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
  h.request.mockReset();
  start.mockReset();
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

describe("useBuildActions", () => {
  it("offers the agent, then each connected app, then the clipboard", async () => {
    h.targets = ["claude", "cursor"];
    await mount({ agent });
    expect(current.entries.map((entry) => entry.id)).toEqual(["agent", "app-claude", "app-cursor", "copy"]);
    expect(current.primary).toMatchObject({ id: "agent", label: messages.PromptDelivery.launchAgent });
    expect(current.label).toBe(messages.CodeAgent.build);
    expect(current.menuActions.some((action) => action.separatorBefore)).toBe(false);
  });

  it("shows ⇧A and ⇧P on what they run, where the record answers them", async () => {
    h.targets = ["claude"];
    const shown = () => current.menuActions.map((action) => action.shortcut);
    await mount({ agent, shortcuts: true });
    expect(shown()).toEqual(["⇧A", "⇧P", undefined]);
    await mount({ agent });
    expect(shown()).toEqual([undefined, undefined, undefined]);
  });

  it("shows the keys on the kind they run, not on the destination that holds it", async () => {
    await mount({ agent, shortcuts: true, kinds: ["plan", "implement", "custom"], primaryKind: "implement" });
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

  it("asks for the agent's settings first, and builds a short prompt once they are confirmed (MIN-1331)", async () => {
    const onDelivered = vi.fn();
    const prompt = vi.fn(() => "Plan MIN-42.");
    await mount({ agent, onDelivered, prompt, kinds: ["plan", "implement"] });
    await act(async () => current.run({ kind: "agent" }, "plan"));
    expect(h.request).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      projectId: "p1", origin: "issue", action: messages.IssueUI.actionWritePlan, subject: "MIN-42 Dark theme", asksInstructions: false,
    }));
    // Cancelled there, nothing was read, moved or sent.
    expect(prompt).not.toHaveBeenCalled();
    expect(onDelivered).not.toHaveBeenCalled();

    await confirm({ withoutFolder: true });
    expect(prompt).toHaveBeenCalledExactlyOnceWith("plan", { short: true });
    expect(start).toHaveBeenCalledExactlyOnceWith("Plan MIN-42.", "plan", expect.objectContaining({ withoutFolder: true }));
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
    await mount({ agent, kinds: ["fix", "review", "custom"], primaryKind: "fix" });
    expect(current.kindEntries?.map((kind) => kind.label)).toEqual([
      messages.PullRequests.cardFix, messages.PromptDelivery.actionReviewPullRequest, messages.IssueUI.actionCustomPrompt,
    ]);
    await act(async () => current.run(current.primary.destination));
    expect(current.primaryKind).toBe("fix");
  });

  it("asks for custom instructions in the launch dialog, and wraps them in the record's prompt", async () => {
    await mount({ agent, kinds: ["implement", "custom"], prompt: (kind, { request }) => `${kind}: ${request}` });
    await act(async () => current.run({ kind: "agent" }, "custom"));
    expect(h.request).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ asksInstructions: true }));
    expect(current.dialogOpen).toBe(false);
    await confirm({ instructions: "Rename it." });
    expect(start).toHaveBeenCalledExactlyOnceWith("custom: Rename it.", "custom", expect.anything());
  });

  it("sends the custom instructions alone where the conversation has the record in context", async () => {
    await mount({ agent, kinds: ["review", "custom"], primaryKind: "review", bareCustomInAgent: true });
    await act(async () => current.run({ kind: "agent" }, "custom"));
    await confirm({ instructions: "Rename it." });
    expect(start).toHaveBeenCalledExactlyOnceWith("Rename it.", "custom", expect.anything());
    // Elsewhere, the instructions are asked for in their own dialog.
    await act(async () => current.run({ kind: "copy" }, "custom"));
    expect(current.dialogOpen).toBe(true);
  });
});
