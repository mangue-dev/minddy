// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CodeUsageMachine } from "@/lib/code-agent/usage";
import { CODE_MACHINE_USAGE_KEY } from "@/lib/query-keys";
import messages from "@/messages/en.json";

const h = vi.hoisted(() => ({ machines: [] as unknown[], reads: 0 }));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/desktop/bridge", () => ({ getDesktopBridge: () => null, desktopBridgePlatform: () => null }));
vi.mock("@/lib/code-sessions-api", () => ({ watchCodeUsageApi: async () => { h.reads += 1; return h.machines; } }));
vi.mock("@/components/mcp-agent-logo", () => ({ McpAgentLogo: () => null }));

import { writeCodeUsagePreferences } from "@/lib/code-agent/use-cli-usage";
import { CodeCliUsagePopoverList, CodeCliUsageReader, CodeCliUsageSection } from "./code-cli-usage";

const MAC = "11111111-1111-4111-8111-111111111111";
const VPS = "22222222-2222-4222-8222-222222222222";
const RESET = Date.parse("2027-01-04T12:00:00Z");

function machine(id: string, name: string, plans: Array<[cli: "claude" | "codex", percent: number, resetsAt: number]>,
  readAt = "2026-12-31T10:00:00.000Z"): CodeUsageMachine {
  return { id, name, kind: "desktop", platform: "darwin", readAt, plans: plans.map(([cli, percent, resetsAt]) =>
    ({ cli, accountId: null, accountName: null, usage: { cli, windows: [{ period: "week", model: null, percent, resetsAt }] } })) };
}

let host: HTMLDivElement;
let root: Root;
let client: QueryClient;
const wait = (ms: number) => act(async () => void await vi.advanceTimersByTimeAsync(ms));
async function render(view: React.ReactNode) {
  await act(async () => root.render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>{view}</NextIntlClientProvider>
    </QueryClientProvider>,
  ));
  await wait(1);
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  localStorage.clear();
  writeCodeUsagePreferences({ shown: true, hidden: [] });
  h.machines = [];
  h.reads = 0;
  client = new QueryClient();
  host = document.createElement("div");
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  client.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the coding agents' plans on a device that runs none (MIN-1431)", () => {
  it("shows those of the online computer, and follows its new readings", async () => {
    h.machines = [machine(MAC, "MacBook", [["claude", 42, RESET]])];
    await render(<CodeCliUsagePopoverList />);
    expect(host.textContent).toContain("Claude Code");
    expect(host.textContent).toContain("42% used");
    // One computer needs no name.
    expect(host.textContent).not.toContain("MacBook");

    h.machines = [machine(MAC, "MacBook", [["claude", 43, RESET]])];
    await act(async () => void client.invalidateQueries({ queryKey: CODE_MACHINE_USAGE_KEY }));
    await wait(1);
    expect(host.textContent).toContain("43% used");
  });

  it("asks every minute while shown, and every five minutes otherwise", async () => {
    h.machines = [machine(MAC, "MacBook", [["claude", 42, RESET]])];
    await render(<CodeCliUsageReader />);
    await wait(4 * 60_000);
    expect(h.reads).toBe(1);
    await wait(60_000);
    expect(h.reads).toBe(2);
    await render(<CodeCliUsagePopoverList />);
    await wait(2 * 60_000);
    expect(h.reads).toBe(4);
  });

  it("does not keep asking when no computer is online", async () => {
    await render(<CodeCliUsageReader />);
    await wait(60 * 60_000);
    expect(h.reads).toBe(1);
  });

  it("names the computers once several report plans, and shows a shared subscription once with its latest figures", async () => {
    h.machines = [
      machine(MAC, "MacBook", [["claude", 42, RESET]]),
      machine(VPS, "VPS", [["claude", 44, RESET + 400], ["codex", 7, RESET + 3_600_000]], "2026-12-31T10:01:00.000Z"),
    ];
    await render(<CodeCliUsagePopoverList />);
    expect(host.querySelectorAll("section")).toHaveLength(2);
    expect(host.textContent).toContain("MacBook, VPS");
    expect(host.textContent).toContain("44% used");
    expect(host.textContent).not.toContain("42% used");
  });

  it("keeps two subscriptions of one agent apart", async () => {
    h.machines = [
      machine(MAC, "MacBook", [["claude", 42, RESET]]), machine(VPS, "VPS", [["claude", 42, RESET + 3_600_000]]),
    ];
    await render(<CodeCliUsagePopoverList />);
    expect(host.querySelectorAll("section")).toHaveLength(2);
  });

  it("hides a plan from the settings, and leaves the section out without a computer online", async () => {
    await render(<CodeCliUsageSection />);
    expect(host.textContent).toBe("");
    h.machines = [machine(MAC, "MacBook", [["claude", 42, RESET], ["codex", 7, RESET]])];
    await act(async () => void client.invalidateQueries({ queryKey: CODE_MACHINE_USAGE_KEY }));
    await wait(1);
    expect(host.textContent).toContain("on your online computers");
    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Show Codex"]')!.click());
    expect(host.textContent).not.toContain("7% used");
    await render(<CodeCliUsagePopoverList />);
    expect(host.textContent).toContain("42% used");
    expect(host.textContent).not.toContain("7% used");
  });
});
