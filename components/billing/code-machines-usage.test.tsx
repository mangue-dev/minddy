// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { CodeDevice } from "@/lib/code-agent/remote";
import { CodeMachinesUsageSection } from "./code-cli-usage";

const h = vi.hoisted(() => ({
  machines: [] as CodeDevice[],
  preferences: { shown: true, hidden: [] as string[] },
}));
vi.mock("@/lib/code-agent/use-code-machines", () => ({ useCodeMachines: () => ({ all: h.machines }) }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({ useCodeBridge: () => null, useCodeDeviceId: () => "here" }));
vi.mock("@/lib/code-agent/use-cli-usage", () => ({
  useCodeCliUsage: () => ({ available: [], usages: [], loading: false }),
  useCodeUsagePreferences: () => h.preferences,
  writeCodeUsagePreferences: vi.fn(),
}));
vi.mock("@/components/mcp-agent-logo", () => ({ McpAgentLogo: () => null }));

function machine(id: string, name: string, usage: CodeDevice["usage"]): CodeDevice {
  return {
    id, kind: "runner", platform: "linux", name, icon: null, version: "0.50.0", clis: ["claude", "codex"],
    capabilities: {}, usage, repoProjects: [], repoFolders: {}, repoPaths: {}, clones: true, seenAt: new Date().toISOString(), offlineAt: null,
    owner: null, sharedProjectIds: [],
  } as CodeDevice;
}

let host: HTMLDivElement;
let root: Root;
async function render() {
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
      <CodeMachinesUsageSection />
    </NextIntlClientProvider>,
  ));
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.machines = [];
  h.preferences = { shown: true, hidden: [] };
  host = document.createElement("div");
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

describe("the coding agents' usage of the other computers (MIN-1212)", () => {
  it("shows each other computer's plans, and leaves out this one", async () => {
    h.machines = [
      machine("here", "This Mac", { claude: { cli: "claude", windows: [{ period: "week", percent: 10, model: null, resetsAt: null }] } }),
      machine("vps", "VPS", {
        claude: { cli: "claude", windows: [{ period: "session", percent: 42, model: null, resetsAt: null }] },
        codex: { cli: "codex", windows: [{ period: "week", percent: 7, model: null, resetsAt: null }] },
      }),
    ];
    await render();
    expect(host.textContent).toContain("VPS");
    expect(host.textContent).not.toContain("This Mac");
    expect(host.textContent).toContain("42% used");
    expect(host.textContent).toContain("7% used");
  });

  it("keeps an agent hidden from the display out of it", async () => {
    h.preferences = { shown: true, hidden: ["codex"] };
    h.machines = [machine("vps", "VPS", {
      claude: { cli: "claude", windows: [{ period: "session", percent: 42, model: null, resetsAt: null }] },
      codex: { cli: "codex", windows: [{ period: "week", percent: 7, model: null, resetsAt: null }] },
    })];
    await render();
    expect(host.textContent).toContain("42% used");
    expect(host.textContent).not.toContain("7% used");
  });

  it("shows nothing when no other computer reports a plan", async () => {
    h.machines = [machine("vps", "VPS", {})];
    await render();
    expect(host.textContent).toBe("");
  });
});
