// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CodeDevice } from "@/lib/code-agent/remote";
import type { Project } from "@/lib/types";
import { CodePlacePicker } from "./code-place-picker";

const FOLDER = { folderName: "website", path: "/Users/lea/dev/website" };
const h = vi.hoisted(() => ({ repo: null as { folderName: string; path: string } | null }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({
  useCodeRepo: () => ({ repo: h.repo, loaded: true }),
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
  h.repo = FOLDER;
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
  const place = () => host.querySelector('button[role="combobox"]')?.getAttribute("aria-label");
  expect(place()).not.toContain(messages.CodeMachines.inWorktree);
  expect(host.querySelectorAll('button[role="combobox"] svg')).toHaveLength(2);
  await render(false);
  await act(async () => host.querySelector<HTMLButtonElement>('button[role="combobox"]')?.click());
  await act(async () => document.querySelector<HTMLButtonElement>('button[role="switch"]')?.click());
  await render(true);
  expect(place()).toContain(messages.CodeMachines.inWorktree);
  expect(host.querySelectorAll('button[role="combobox"] svg')).toHaveLength(3);
});

it("still says where a started conversation works, with nothing to change", async () => {
  await render(true);
  await act(async () => host.querySelector<HTMLButtonElement>('button[role="combobox"]')?.click());
  const popover = document.querySelector('[data-slot="popover-content"]');
  expect(popover?.textContent).toContain("Laptop");
  expect(popover?.textContent).toContain("website");
  const toggle = popover?.querySelector<HTMLButtonElement>('button[role="switch"]');
  expect(toggle?.disabled).toBe(true);
  expect([...popover?.querySelectorAll<HTMLButtonElement>("button") ?? []]
    .filter((button) => !button.disabled).map((button) => button.getAttribute("aria-label")))
    .toEqual([messages.CodeMachines.placeWorktreeInfoLabel]);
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
  const folder = document.querySelector(`button[aria-label="${messages.CodeMachines.placeFolder}"]`);
  expect(folder?.textContent).toBe("website");
  vi.useFakeTimers();
  await act(async () => {
    folder?.dispatchEvent(new MouseEvent("pointermove", { bubbles: true }));
    vi.advanceTimersByTime(1_000);
  });
  vi.useRealTimers();
  expect(document.querySelector('[role="tooltip"]')?.textContent).toBe("/Users/lea/dev/website");
});

describe("a conversation without a project or its folder (MIN-1308)", () => {
  const labels = messages.CodeMachines;
  const show = (props: Partial<Parameters<typeof CodePlacePicker>[0]>) => act(async () => root.render(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
      <TooltipProvider>
        <CodePlacePicker project={PROJECT} machines={[LAPTOP]} chosenId="here" localId="here" local {...props} />
      </TooltipProvider>
    </NextIntlClientProvider>,
  ));
  const openPicker = () => act(async () => host.querySelector<HTMLButtonElement>('button[role="combobox"]')?.click());
  const row = (label: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  const openRow = (label: string) => act(async () => {
    row(label)?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    row(label)?.click();
  });
  const option = (text: string) => [...document.querySelectorAll<HTMLElement>('[role="option"], [cmdk-item]')]
    .find((item) => item.textContent === text);

  beforeEach(() => {
    Element.prototype.scrollIntoView ??= () => {};
    Element.prototype.hasPointerCapture ??= () => false;
  });

  it("offers no project in the list, even to someone with a single one", async () => {
    const onProjectChange = vi.fn();
    await show({ projects: [PROJECT], onProjectChange });
    await openPicker();
    await openRow(labels.placeProject);
    await act(async () => option(labels.noProject)?.click());
    expect(onProjectChange).toHaveBeenCalledWith(null);
  });

  it("names the absence of a project and shows no folder to choose", async () => {
    await show({ project: null, projects: [PROJECT], onProjectChange: () => {}, withoutFolder: true });
    const trigger = host.querySelector<HTMLButtonElement>('button[role="combobox"]');
    expect(trigger?.getAttribute("aria-label")).toContain(labels.noProject);
    await openPicker();
    expect(row(labels.placeProject)?.textContent).toBe(labels.noProject);
    expect(row(labels.placeFolder)).toBeNull();
  });

  it("works without the project's folder, or in it again", async () => {
    const onWithoutFolderChange = vi.fn();
    await show({ onMachineChange: () => {}, onWithoutFolderChange });
    await openPicker();
    await openRow(labels.placeFolder);
    await act(async () => option(labels.noFolder)?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    expect(onWithoutFolderChange).toHaveBeenLastCalledWith(true);

    await show({ onMachineChange: () => {}, onWithoutFolderChange, withoutFolder: true });
    expect(row(labels.placeFolder)?.textContent).toBe(labels.noFolder);
    expect(host.querySelector('button[role="combobox"]')?.getAttribute("aria-label")).toContain(labels.worksWithoutFolder);
  });

  it("says that the folder is still to choose, and offers none to a computer too old to do without", async () => {
    h.repo = null;
    await show({ onMachineChange: () => {} });
    await openPicker();
    expect(row(labels.placeFolder)?.textContent).toBe(labels.folderMissing);
    await openRow(labels.placeFolder);
    expect(option(labels.noFolder)).toBeUndefined();
    expect(option(messages.Settings.codeRepoChoose)).toBeDefined();
  });

  it("marks a started conversation without a folder, and names one without a project", async () => {
    await show({ withoutFolder: true });
    const place = () => host.querySelector('button[role="combobox"]')?.getAttribute("aria-label");
    expect(place()).toContain(labels.worksWithoutFolder);
    await show({ project: null, withoutFolder: true });
    expect(place()).toBe(`${labels.noProject} on Laptop (this computer)`);
    // Its project is unknown here: nothing is claimed about it.
    await show({ project: undefined });
    expect(host.querySelector('[role="img"]')).toBeNull();
  });
});
