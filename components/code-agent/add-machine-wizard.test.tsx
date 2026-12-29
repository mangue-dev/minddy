// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CodeDevice } from "@/lib/code-agent/remote";
import type { Project } from "@/lib/types";
import messages from "@/messages/en.json";

const h = vi.hoisted(() => ({
  devices: [] as unknown[],
  projects: [] as unknown[],
  hidden: new Set<string>(),
  share: vi.fn(),
  copy: vi.fn(),
}));
vi.mock("@/lib/code-sessions-api", () => ({
  createRunnerPairingApi: async () => ({
    deviceId: "vps", code: "ABCD1234", expiresAt: new Date(Date.now() + 900_000).toISOString(),
  }),
  fetchRunnerPairingApi: async () => ({ status: "paired" }),
  shareCodeDeviceApi: h.share,
}));
vi.mock("@/lib/code-agent/use-code-machines", () => ({ useCodeMachines: () => ({ all: h.devices }) }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({ projects: h.projects }) }));
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: { id: "me" } }),
  useAuthOptional: () => ({ user: { id: "me", user_metadata: {} } }),
}));
vi.mock("@/lib/use-hidden-projects", () => ({ useHiddenProjects: () => ({ hiddenProjectIds: h.hidden }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/settings" }));

import { AddMachineWizard } from "./add-machine-wizard";
import { ShareMachineDialog } from "./code-machine-share";

const project = (id: string, name: string) =>
  ({ id, name, key: id.toUpperCase(), owner_id: "me", icon_url: null, created_at: "2026-01-01" }) as unknown as Project;
const device = (sharedProjectIds: string[] = []) => ({
  id: "vps", name: "VPS", kind: "runner" as const, platform: "linux" as const, icon: "server" as const, version: "99.0.0",
  clis: ["claude" as const], capabilities: {}, repoProjects: [], repoFolders: {}, repoPaths: {}, clones: true,
  seenAt: new Date().toISOString(), offlineAt: null, owner: null, sharedProjectIds,
}) satisfies CodeDevice;

let host: HTMLDivElement;
let root: Root;
const onOpenChange = vi.fn();

async function render(node: React.ReactNode) {
  await act(async () => root.render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
        <TooltipProvider>{node}</TooltipProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  ));
}
// A leaving step stays mounted while it fades out: the last match is the current one.
const last = <T extends Element>(selector: string) => [...document.querySelectorAll<T>(selector)].at(-1);
const submit = () => last<HTMLButtonElement>("[data-wizard-cta]");
const step = () => last<HTMLElement>("[data-step-id]")?.dataset.stepId;
const field = () => last<HTMLButtonElement>('button[aria-label^="Projects: "]');
const options = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')];
async function click(target: HTMLElement | undefined) {
  expect(target).toBeDefined();
  await act(async () => target!.click());
}
const pick = (name: string) => click(options().find((option) => option.textContent === name));

beforeEach(() => {
  vi.clearAllMocks();
  h.devices = [device()];
  h.projects = [project("web", "Website"), project("app", "Mobile app"), project("old", "Old site")];
  h.hidden = new Set(["old"]);
  h.share.mockResolvedValue(undefined);
  h.copy.mockResolvedValue(undefined);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: h.copy } });
  Element.prototype.scrollIntoView = () => {};
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

async function openShareStep() {
  await render(<AddMachineWizard open onOpenChange={onOpenChange} />);
  await click(submit());
  await click(submit());
  await act(async () => {});
  expect(step()).toBe("clis");
  await click(submit());
  expect(step()).toBe("share");
}

describe("AddMachineWizard", () => {
  it("stays on the install step once the command is copied", async () => {
    await render(<AddMachineWizard open onOpenChange={onOpenChange} />);
    await click(submit());
    expect(step()).toBe("install");
    await click(last<HTMLButtonElement>('button[aria-label="Copy"]'));
    expect(h.copy).toHaveBeenCalledWith(expect.stringContaining("ABCD-1234"));
    expect(last('button[aria-label="Copy"]')?.getAttribute("data-copied")).toBe("true");
    expect(step()).toBe("install");
  });

  it("shares with the projects picked in the menu, and leaves the hidden ones out", async () => {
    await openShareStep();
    expect(submit()?.textContent).toBe("Skip");
    await click(field());
    expect(options().map((option) => option.textContent)).toEqual(["Website", "Mobile app"]);
    await pick("Website");
    await pick("Mobile app");
    expect(field()?.textContent).toBe("Website and Mobile app");
    expect(submit()?.textContent).toBe("Done");
    await click(submit());
    expect(h.share).toHaveBeenCalledWith("vps", ["web", "app"]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shares nothing when the step is skipped", async () => {
    await openShareStep();
    await click(submit());
    expect(h.share).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe("ShareMachineDialog", () => {
  it("keeps listing a hidden project the computer is shared with, so the share can end", async () => {
    await render(<ShareMachineDialog device={device(["old"])} onClose={() => {}} onSaved={() => {}} />);
    expect(field()?.textContent).toBe("Old site");
    await click(field());
    await pick("Old site");
    expect(options().map((option) => option.textContent)).toContain("Old site");
    await click(last<HTMLButtonElement>('button[type="submit"]'));
    expect(h.share).toHaveBeenCalledWith("vps", []);
  });
});
