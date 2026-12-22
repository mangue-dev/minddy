// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CodeDevice } from "@/lib/code-agent/remote";
import type { Project } from "@/lib/types";
import { CodePlacePicker } from "./code-place-picker";

vi.mock("@/lib/code-agent/use-code-desktop", () => ({
  useCodeRepo: () => ({ repo: { folderName: "website" }, loaded: true }),
}));
vi.mock("./code-folder-browser", () => ({
  CodeFolderBrowser: () => null,
  useHereRepoFolderChooser: () => ({ choosing: false, choose: () => {}, browser: null }),
}));
vi.mock("@/components/project-orb", () => ({ ProjectOrb: () => null }));

const PROJECT = { id: "p1", name: "Website", key: "WEB", icon_url: null } as Project;
const LAPTOP = {
  id: "here", kind: "desktop", platform: "darwin", name: "Laptop", icon: null, clis: ["claude"], repoProjects: ["p1"],
  repoFolders: { p1: "website" }, seenAt: new Date().toISOString(), offlineAt: null,
} as unknown as CodeDevice;

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
const chosen = vi.fn();

function Picker({ started = false }: { started?: boolean }) {
  const [worktree, setWorktree] = useState(false);
  return (
    <CodePlacePicker
      project={PROJECT}
      machines={[LAPTOP]}
      chosenId="here"
      localId="here"
      local
      onMachineChange={() => {}}
      worktree={worktree}
      onWorktreeChange={(next) => {
        chosen(next);
        setWorktree(next);
      }}
      disabled={started}
    />
  );
}

const render = (started: boolean) => act(async () => root.render(
  <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
    <TooltipProvider><Picker started={started} /></TooltipProvider>
  </NextIntlClientProvider>,
));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it("offers a worktree as a switch, off at first, which its label works too (MIN-1233)", async () => {
  await render(false);
  await act(async () => host.querySelector<HTMLButtonElement>('button[role="combobox"]')?.click());
  const label = [...document.querySelectorAll("label")].find((item) => item.textContent === messages.CodeMachines.placeWorktree);
  const toggle = document.querySelector<HTMLButtonElement>('button[role="switch"]');
  expect(label?.htmlFor).toBe(toggle?.id);
  expect(toggle?.getAttribute("aria-checked")).toBe("false");
  await act(async () => label?.click());
  expect(toggle?.getAttribute("aria-checked")).toBe("true");
  await act(async () => toggle?.click());
  expect(chosen.mock.calls).toEqual([[true], [false]]);
});

it("offers nothing to choose once the conversation starts", async () => {
  await render(true);
  expect(host.querySelector("button")).toBeNull();
});
