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
  useCodeRepo: () => ({ repo: { folderName: "website", path: "/Users/lea/dev/website" }, loaded: true }),
}));
vi.mock("./code-folder-browser", () => ({
  CodeFolderBrowser: () => null,
  useHereRepoFolderChooser: () => ({ choosing: false, choose: () => {}, browser: null }),
}));
vi.mock("@/components/project-orb", () => ({ ProjectOrb: () => null }));

const PROJECT = { id: "p1", name: "Website", key: "WEB", icon_url: null } as Project;
const LAPTOP = {
  id: "here", kind: "desktop", platform: "darwin", name: "Laptop", icon: null, clis: ["claude"], repoProjects: ["p1"],
  repoFolders: { p1: "website" }, repoPaths: { p1: "/Users/lea/dev/website" }, seenAt: new Date().toISOString(), offlineAt: null,
} as unknown as CodeDevice;

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
const chosen = vi.fn();

function Picker({ started = false, inline }: { started?: boolean; inline?: "machine" | "project" }) {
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
      inline={inline}
    />
  );
}

const render = (started: boolean, inline?: "machine" | "project") => act(async () => root.render(
  <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
    <TooltipProvider><Picker started={started} inline={inline} /></TooltipProvider>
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

it("marks a conversation in a worktree after the computer, and nothing in the project's folder", async () => {
  await render(true);
  const place = () => host.querySelector('[role="img"]')?.getAttribute("aria-label");
  expect(place()).not.toContain(messages.CodeMachines.inWorktree);
  expect(host.querySelectorAll('[role="img"] svg')).toHaveLength(1);
  await render(false);
  await act(async () => host.querySelector<HTMLButtonElement>('button[role="combobox"]')?.click());
  await act(async () => document.querySelector<HTMLButtonElement>('button[role="switch"]')?.click());
  await render(true);
  expect(place()).toContain(messages.CodeMachines.inWorktree);
  expect(host.querySelectorAll('[role="img"] svg')).toHaveLength(2);
});

it("offers nothing to choose once the conversation starts", async () => {
  await render(true);
  expect(host.querySelector("button")).toBeNull();
});

it.each([
  ["machine", "Laptop (this computer)"],
  ["project", "Website"],
] as const)("opens the whole popover from the %s in the start screen's sentence (MIN-1234)", async (inline, text) => {
  await render(false, inline);
  const trigger = host.querySelector<HTMLButtonElement>("button");
  expect(trigger?.textContent).toBe(text);
  await act(async () => trigger?.click());
  const labels = messages.CodeMachines;
  for (const row of [labels.placeComputer, labels.placeProject, labels.placeFolder, labels.placeWorktree]) {
    expect(document.querySelector('[data-slot="popover-content"]')?.textContent).toContain(row);
  }
});

it("says whether the computer is online in the list, not on the select itself", async () => {
  await render(false);
  await act(async () => host.querySelector<HTMLButtonElement>('button[role="combobox"]')?.click());
  const select = document.querySelector(`button[aria-label="${messages.CodeMachines.placeComputer}"]`);
  expect(select?.textContent).toContain("Laptop");
  expect(select?.querySelector(`[aria-label="${messages.CodeMachines.online}"]`)).toBeNull();
});

it("shows the folder's full path on hover (MIN-1234)", async () => {
  await render(false);
  await act(async () => host.querySelector<HTMLButtonElement>('button[role="combobox"]')?.click());
  const folder = [...document.querySelectorAll<HTMLElement>("span[tabindex]")].find((item) => item.textContent === "website");
  vi.useFakeTimers();
  await act(async () => {
    folder?.dispatchEvent(new MouseEvent("pointermove", { bubbles: true }));
    vi.advanceTimersByTime(1_000);
  });
  vi.useRealTimers();
  expect(document.querySelector('[role="tooltip"]')?.textContent).toBe("/Users/lea/dev/website");
});
