// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import messages from "@/messages/en.json";
import type { CodeDevice } from "@/lib/code-agent/remote";
import { ProjectCodeRepoSection } from "./project-code-repo-section";

const h = vi.hoisted(() => ({
  machines: [] as unknown[],
  localId: null as string | null,
  canWrite: true,
  repo: null as { folderName: string; path: string; git: boolean } | null,
  forget: vi.fn(),
  chooseHere: vi.fn(),
}));
vi.mock("@/lib/code-agent/use-code-machine-choice", () => ({
  useCodeMachineChoice: () => ({ machines: h.machines, localId: h.localId, loaded: true }),
}));
vi.mock("@/lib/use-project-capabilities", () => ({ useProjectCapabilities: () => ({ canWrite: h.canWrite }) }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({
  useCodeRepo: () => ({ repo: h.repo, loaded: true, forget: h.forget }),
}));
vi.mock("@/components/code-agent/code-folder-browser", () => ({
  CodeFolderBrowser: ({ deviceId, projectId }: { deviceId: string; projectId: string }) => (
    <div data-testid="browser">{`${deviceId}:${projectId}`}</div>
  ),
  useHereRepoFolderChooser: () => ({ choose: h.chooseHere, choosing: false, browser: null }),
}));
vi.mock("@/components/code-agent/add-machine-wizard", () => ({
  AddMachineWizard: () => <div data-testid="wizard" />,
}));

const machine = (id: string, over: Partial<CodeDevice> = {}): CodeDevice => ({
  id, kind: "runner", name: id, icon: null, platform: "linux", version: "0.60.2", clis: [], capabilities: {},
  repoProjects: [], repoFolders: {}, repoPaths: {}, clones: false, seenAt: new Date().toISOString(), offlineAt: null,
  owner: null, sharedProjectIds: [], ...over,
});
const linked = { repoProjects: ["p1"], repoFolders: { p1: "website" }, repoPaths: { p1: "/srv/website" } };

let host: HTMLDivElement;
let root: Root;

async function render() {
  await act(async () => {
    root.render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <TooltipProvider>
          <ProjectCodeRepoSection projectId="p1" />
        </TooltipProvider>
      </NextIntlClientProvider>,
    );
  });
}
const buttons = () => [...host.querySelectorAll("button")].filter((candidate) => candidate.textContent?.trim());
const button = (name: string) => buttons().find((candidate) => candidate.textContent?.trim() === name);
const click = (name: string) => act(async () => button(name)!.click());

beforeEach(() => {
  vi.clearAllMocks();
  h.machines = [];
  h.localId = null;
  h.canWrite = true;
  h.repo = null;
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("the project's folder on each computer (MIN-1321)", () => {
  it("chooses, changes and forgets the folder of this computer, listed first", async () => {
    h.localId = "laptop";
    h.machines = [machine("mini"), machine("laptop", { kind: "desktop" })];
    await render();
    expect(host.textContent!.indexOf("laptop (this computer)")).toBeLessThan(host.textContent!.indexOf("mini"));
    expect(button("Forget")).toBeUndefined();
    await click("Choose folder");
    expect(h.chooseHere).toHaveBeenCalledOnce();

    // What the desktop app says wins over this computer's last report.
    h.repo = { folderName: "website", path: "/Users/camille/website", git: true };
    await render();
    expect(host.textContent).toContain("website");
    expect(button("Change")).toBeDefined();
    await click("Forget");
    expect(h.forget).toHaveBeenCalledOnce();
  });

  it("browses the folders of a runner from any device", async () => {
    h.machines = [machine("mini", linked)];
    await render();
    expect(host.textContent).toContain("website");
    await click("Change");
    expect(host.querySelector('[data-testid="browser"]')!.textContent).toBe("mini:p1");
  });

  it("waits for a runner that is offline", async () => {
    h.machines = [machine("mini", { offlineAt: new Date().toISOString() })];
    await render();
    expect(button("Choose folder")!.disabled).toBe(true);
  });

  it("only shows a runner's folder to a reader, whose choice the server refuses", async () => {
    h.machines = [machine("mini", linked)];
    h.canWrite = false;
    await render();
    expect(host.textContent).toContain("website");
    expect(buttons()).toEqual([]);
  });

  it("sends the person to another computer's desktop app for its folder", async () => {
    h.machines = [machine("studio", { kind: "desktop" })];
    await render();
    expect(host.textContent).toContain("Choose it on studio");
    expect(buttons()).toEqual([]);
  });

  it("leaves out a runner a teammate shared, and offers to add a computer when none is left", async () => {
    h.machines = [machine("theirs", { owner: { id: "u2", name: "Alex" }, sharedProjectIds: ["p1"] } as Partial<CodeDevice>)];
    await render();
    expect(host.textContent).not.toContain("theirs");
    expect(host.textContent).toContain("No computer yet.");
    await click("Add a computer");
    expect(host.querySelector('[data-testid="wizard"]')).not.toBeNull();
  });
});
