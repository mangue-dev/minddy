// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CodeAgentCli } from "./capabilities";
import type { CodeCliStatus, CodeEventMessage } from "./desktop";
import type { CodeCliUsage } from "./usage";

const signedIn = (cli: CodeAgentCli) => ({ cli, installed: true, signedIn: true }) as CodeCliStatus;
const plan = (cli: CodeAgentCli, percent: number): CodeCliUsage =>
  ({ cli, windows: [{ period: "session", model: null, percent, resetsAt: null }] });

/** The plan of a CLI's own account. */
const mainPlan = (cli: CodeAgentCli, percent: number): CodePlanUsage =>
  ({ key: cli, cli, accountId: null, name: null, usage: plan(cli, percent) });

const bridge = {
  clis: vi.fn(async (): Promise<CodeCliStatus[]> => [signedIn("claude"), signedIn("codex")]),
  usage: vi.fn(async (cli: CodeAgentCli, _accountId?: string | null): Promise<CodeCliUsage | null> => plan(cli, 10)),
  onEvent: vi.fn((handler: (message: CodeEventMessage) => void) => {
    listeners.add(handler);
    return () => void listeners.delete(handler);
  }),
};
const listeners = new Set<(message: CodeEventMessage) => void>();
vi.mock("@/lib/desktop/bridge", () => ({ getDesktopBridge: () => ({ code: bridge }), desktopBridgePlatform: () => "darwin" }));

import { useCodeCliUsage, writeCodeUsagePreferences, type CodePlanUsage } from "./use-cli-usage";

let root: Root;
let client: QueryClient;
let shown: CodePlanUsage[];

function Background() {
  useCodeCliUsage();
  return null;
}
function Popover() {
  shown = useCodeCliUsage().usages;
  return null;
}
const render = (popover = false) => act(async () => root.render(
  <QueryClientProvider client={client}>
    <Background />
    {popover ? <Popover /> : null}
  </QueryClientProvider>,
));
const wait = (ms: number) => act(async () => void await vi.advanceTimersByTimeAsync(ms));
const reads = (cli: CodeAgentCli) => bridge.usage.mock.calls.filter(([read]) => read === cli).length;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  bridge.usage.mockImplementation(async (cli) => plan(cli, 10));
  focusManager.setFocused(true);
  window.localStorage.clear();
  shown = [];
  client = new QueryClient();
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  client.clear();
  focusManager.setFocused(undefined);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("the plans of this computer's coding agents (MIN-1401)", () => {
  it("are read every minute without a usage view, which then opens on them and reads nothing", async () => {
    await render();
    await wait(0);
    expect(reads("claude")).toBe(1);
    bridge.usage.mockImplementation(async (cli) => plan(cli, 42));
    await wait(60_000);
    expect(reads("claude")).toBe(2);

    await wait(45_000);
    await render(true);
    expect(shown).toEqual([mainPlan("claude", 42), mainPlan("codex", 42)]);
    await wait(10_000);
    expect(reads("claude")).toBe(2);

    // Two views share one read a minute.
    await wait(5_000);
    expect(reads("claude")).toBe(3);
  });

  it("are not read while the window is hidden, and are read again when it shows", async () => {
    await render();
    await wait(0);
    act(() => focusManager.setFocused(false));
    await wait(10 * 60_000);
    expect(reads("claude")).toBe(1);
    await act(async () => focusManager.setFocused(true));
    await wait(0);
    expect(reads("claude")).toBe(2);
  });

  it("are read again when a turn ends", async () => {
    await render();
    await wait(0);
    act(() => listeners.forEach((listener) =>
      listener({ sessionId: "s1", events: [{ type: "turn_finished" }] } as unknown as CodeEventMessage)));
    await wait(1_500);
    expect(reads("claude")).toBe(2);
  });

  it("stay shown when a read fails, and go once it has failed for a quarter of an hour", async () => {
    await render(true);
    await wait(0);
    bridge.usage.mockImplementation(async () => null);
    await wait(5 * 60_000);
    expect(shown).toHaveLength(2);
    await wait(11 * 60_000);
    expect(shown).toHaveLength(0);
  });

  it("are not read for an agent the person hid", async () => {
    writeCodeUsagePreferences({ shown: true, hidden: ["codex"] });
    await render(true);
    await wait(0);
    expect(shown).toEqual([mainPlan("claude", 10)]);
    expect(reads("codex")).toBe(0);
  });

  it("are read for each account signed in, and hidden one by one (MIN-1280)", async () => {
    bridge.clis.mockResolvedValue([{ ...signedIn("claude"), accounts: [
      { id: "aaaaaaaaaaaa", name: "Work", signedIn: true }, { id: "bbbbbbbbbbbb", name: "Old", signedIn: false }] }]);
    bridge.usage.mockImplementation(async (cli, accountId) => plan(cli, accountId ? 80 : 10));
    const work: CodePlanUsage = { key: "claude:aaaaaaaaaaaa", cli: "claude", accountId: "aaaaaaaaaaaa", name: "Work", usage: plan("claude", 80) };
    await render(true);
    await wait(0);
    expect(shown).toEqual([mainPlan("claude", 10), work]);
    expect(reads("claude")).toBe(2);
    await act(async () => writeCodeUsagePreferences({ shown: true, hidden: ["claude"] }));
    expect(shown).toEqual([work]);
  });

  it("follow an agent that another view finds signed in later", async () => {
    bridge.clis.mockResolvedValue([signedIn("claude")]);
    await render();
    await wait(0);
    bridge.clis.mockResolvedValue([signedIn("claude"), signedIn("codex")]);
    await render(true);
    await render(false);
    const before = reads("codex");
    await wait(60_000);
    expect(reads("codex")).toBe(before + 1);
  });
});
