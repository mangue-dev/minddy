// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CodeDevice } from "./remote";
import { useCodeMachineChoice, type CodeMachineChoice } from "./use-code-machine-choice";

const h = vi.hoisted(() => ({
  bridge: null as object | null, localId: null as string | null, devices: [] as CodeDevice[],
  projectId: "p1" as string | null,
}));
vi.mock("./use-code-desktop", () => ({ useCodeBridge: () => h.bridge, useCodeDeviceId: () => h.localId }));
vi.mock("./use-code-machines", () => ({
  useCodeMachines: () => ({ all: h.devices, devices: h.devices, available: h.devices.length > 0, loaded: true,
    online: () => null }),
}));
vi.mock("@/lib/desktop/bridge", () => ({ getDesktopBridge: () => null, desktopBridgePlatform: () => null }));

/** A machine online with Claude Code ready. */
function machine(id: string, change: Partial<CodeDevice> = {}): CodeDevice {
  return {
    id, kind: "runner", name: id, icon: null, version: null, platform: "linux", clis: ["claude"], capabilities: {},
    repoProjects: [], repoFolders: {}, repoPaths: {}, clones: false, seenAt: new Date().toISOString(), offlineAt: null,
    owner: null, sharedProjectIds: [], ...change,
  };
}

let root: Root;
let current: CodeMachineChoice;
function Probe() {
  current = useCodeMachineChoice(h.projectId);
  return null;
}
const mount = () => act(async () => root.render(<Probe />));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  window.localStorage.clear();
  Object.assign(h, { bridge: null, localId: null, devices: [], projectId: "p1" });
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

describe("the computer a new code conversation starts on (MIN-1212, MIN-1214)", () => {
  it("prefers a computer online that has the project's repository, else the first online", async () => {
    h.devices = [machine("first"), machine("with-repo", { repoProjects: ["p1"] })];
    await mount();
    expect(current.chosenId).toBe("with-repo");
    h.devices = [machine("first"), machine("second")];
    await mount();
    expect(current.chosenId).toBe("first");
  });

  it("skips a computer offline or without a CLI ready", async () => {
    h.devices = [
      machine("asleep", { repoProjects: ["p1"], seenAt: new Date(Date.now() - 3_600_000).toISOString() }),
      machine("no-cli", { repoProjects: ["p1"], clis: [] }),
      machine("ready"),
    ];
    await mount();
    expect(current.chosenId).toBe("ready");
  });

  it("starts on this computer in the desktop app", async () => {
    h.bridge = {};
    h.localId = "here";
    h.devices = [machine("with-repo", { repoProjects: ["p1"] })];
    await mount();
    expect(current).toMatchObject({ chosenId: "here", local: true });
  });

  it("keeps the computer picked for the project, and leaves it on its own once it goes offline", async () => {
    h.bridge = {};
    h.localId = "here";
    h.devices = [machine("mini")];
    await mount();
    await act(async () => current.choose("mini"));
    expect(current).toMatchObject({ chosenId: "mini", local: false });
    h.devices = [machine("mini", { offlineAt: new Date().toISOString() })];
    await mount();
    expect(current).toMatchObject({ chosenId: "here", local: true });
  });

  it("prefers a computer recent enough for a conversation without a project, chosen apart from the projects' (MIN-1308)", async () => {
    h.devices = [machine("old", { version: "0.60.1" }), machine("recent", { version: "0.60.2" })];
    h.projectId = null;
    await mount();
    expect(current.chosenId).toBe("recent");
    await act(async () => current.choose("old"));
    expect(current.chosenId).toBe("old");
    h.projectId = "p1";
    h.devices = [machine("recent", { version: "0.60.2" }), machine("old", { version: "0.60.1" })];
    await mount();
    expect(current.chosenId).toBe("recent");
  });

  it("chooses none while no computer can run the agent", async () => {
    h.devices = [machine("asleep", { offlineAt: new Date().toISOString() })];
    await mount();
    expect(current.chosenId).toBeNull();
    expect(current.machines.map((device) => device.id)).toEqual(["asleep"]);
  });
});
