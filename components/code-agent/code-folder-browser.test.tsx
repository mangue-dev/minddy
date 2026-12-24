// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { CodeFolderListing, CodeMachineRequestInput } from "@/lib/code-agent/remote";
import { CodeFolderBrowser } from "./code-folder-browser";

const h = vi.hoisted(() => ({
  ask: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  /** This computer's desktop app, when the test browses it. */
  bridge: null as null | {
    listFolders: (path: string | null) => Promise<unknown>;
    linkRepo: (projectId: string, path: string) => Promise<unknown>;
  },
}));
vi.mock("@/lib/code-sessions-api", () => ({
  askCodeMachineApi: (deviceId: string, input: CodeMachineRequestInput) => h.ask(deviceId, input),
}));
vi.mock("sonner", () => ({ toast: { success: h.success, error: h.error } }));
vi.mock("@/lib/projects-context", () => ({
  useProjects: () => ({ projects: [{ id: "p1", name: "Website", key: "WEB", icon_url: null }] }),
}));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({
  useCodeBridge: () => h.bridge,
  useCodeRepo: () => ({
    repo: null, loaded: true, choose: vi.fn(), forget: vi.fn(),
    link: h.bridge ? (path: string) => h.bridge!.linkRepo("p1", path) : null,
  }),
  canBrowseFoldersHere: () => false,
}));

const listing = (path: string, repo: boolean, folders: CodeFolderListing["folders"]): CodeFolderListing => ({
  path, parent: path === "/home/camille" ? null : "/home/camille", repo, truncated: false, folders,
  places: [{ kind: "home", label: "camille", path: "/home/camille" }],
});
const HOME = listing("/home/camille", false, [
  { name: "website", path: "/home/camille/website", repo: true },
  { name: "notes", path: "/home/camille/notes", repo: false },
]);
const WEBSITE = listing("/home/camille/website", true, [{ name: "src", path: "/home/camille/website/src", repo: false }]);

let host: HTMLDivElement;
let root: Root;
const onOpenChange = vi.fn();
const onLinked = vi.fn();

async function render(deviceId: string | null = "mini", onPicked?: (choice: { path: string; folderName: string }) => void) {
  await act(async () => {
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <CodeFolderBrowser open onOpenChange={onOpenChange} deviceId={deviceId} machineName="Mac mini"
            projectId={onPicked ? "" : "p1"} projectName={onPicked ? "Draft" : undefined} onLinked={onLinked}
            onPicked={onPicked} />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );
  });
}
const button = (name: string) =>
  [...document.body.querySelectorAll("button")].find((candidate) => candidate.textContent?.trim() === name);
async function click(target: HTMLElement | undefined) {
  expect(target).toBeDefined();
  await act(async () => target!.click());
}

beforeEach(() => {
  vi.clearAllMocks();
  h.bridge = null;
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

describe("choosing a project's folder on a runner from another device (MIN-1212)", () => {
  it("opens the home folder, goes into a repository and links it", async () => {
    h.ask.mockImplementation(async (_device: string, input: CodeMachineRequestInput) =>
      input.kind === "link_repo" ? { status: "done", folderName: "website" }
        : { status: "done", listing: input.path === WEBSITE.path ? WEBSITE : HOME });
    await render();
    expect(h.ask).toHaveBeenCalledWith("mini", { kind: "browse", path: null });
    expect(document.body.textContent).toContain("notes");
    // The home folder is in no repository: it can be used, and what that changes is said.
    expect(button(messages.CodeMachines.folderUse)?.disabled).toBe(false);
    expect(document.body.textContent).toContain(messages.CodeMachines.folderNoGit);

    await click([...document.body.querySelectorAll("li button")].find((item) => item.textContent?.includes("website")) as HTMLElement);
    expect(h.ask).toHaveBeenLastCalledWith("mini", { kind: "browse", path: WEBSITE.path });
    expect(document.body.textContent).not.toContain(messages.CodeMachines.folderNoGit);

    await click(button(messages.CodeMachines.folderUse));
    expect(h.ask).toHaveBeenLastCalledWith("mini", { kind: "link_repo", projectId: "p1", path: WEBSITE.path });
    expect(h.success).toHaveBeenCalledWith("website linked on Mac mini.");
    expect(onLinked).toHaveBeenCalledWith("website");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("links a folder without git, and says when the runner is too old to take it (MIN-1291)", async () => {
    h.ask.mockImplementation(async (_device: string, input: CodeMachineRequestInput) =>
      input.kind === "link_repo" ? { status: "failed", reason: "not_git" } : { status: "done", listing: HOME });
    await render();
    await click(button(messages.CodeMachines.folderUse));
    expect(h.ask).toHaveBeenLastCalledWith("mini", { kind: "link_repo", projectId: "p1", path: HOME.path });
    expect(h.error).toHaveBeenCalledWith(messages.Settings.codeRepoNotGit);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("picks a folder for a project not created yet, without linking it", async () => {
    h.ask.mockImplementation(async (_device: string, input: CodeMachineRequestInput) =>
      ({ status: "done", listing: input.kind === "browse" && input.path === WEBSITE.path ? WEBSITE : HOME }));
    const onPicked = vi.fn();
    await render("mini", onPicked);
    expect(document.body.textContent).toContain("Folder for Draft");
    await click([...document.body.querySelectorAll("li button")].find((item) => item.textContent?.includes("website")) as HTMLElement);
    await click(button(messages.CodeMachines.folderUse));
    expect(onPicked).toHaveBeenCalledWith({ path: WEBSITE.path, folderName: "website" });
    expect(h.ask).not.toHaveBeenCalledWith("mini", expect.objectContaining({ kind: "link_repo" }));
    expect(h.success).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("says the computer is offline, and tries again", async () => {
    h.ask.mockResolvedValueOnce({ status: "failed", reason: "device_offline" })
      .mockResolvedValueOnce({ status: "done", listing: HOME });
    await render();
    expect(document.body.textContent).toContain("Mac mini is offline.");
    await click(button(messages.Common.retry));
    expect(document.body.textContent).toContain("notes");
  });

  it("opens a typed path", async () => {
    h.ask.mockImplementation(async (_device: string, input: CodeMachineRequestInput) =>
      ({ status: "done", listing: input.kind === "browse" && input.path === WEBSITE.path ? WEBSITE : HOME }));
    await render();
    const field = document.body.querySelector<HTMLInputElement>(`input[aria-label="${messages.CodeMachines.folderPath}"]`)!;
    expect(field.value).toBe(HOME.path);
    await act(async () => {
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      setValue.call(field, WEBSITE.path);
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => field.form!.requestSubmit());
    expect(h.ask).toHaveBeenLastCalledWith("mini", { kind: "browse", path: WEBSITE.path });
    expect(button(messages.CodeMachines.folderUse)?.disabled).toBe(false);
  });

  it("browses this computer through the desktop app, never through the server", async () => {
    const listFolders = vi.fn(async (path: string | null) =>
      ({ status: "done", listing: path === WEBSITE.path ? WEBSITE : HOME }));
    const linkRepo = vi.fn(async () => ({ status: "chosen", folderName: "website" }));
    h.bridge = { listFolders, linkRepo };
    await render(null);
    expect(listFolders).toHaveBeenCalledWith(null);
    await click([...document.body.querySelectorAll("li button")].find((item) => item.textContent?.includes("website")) as HTMLElement);
    await click(button(messages.CodeMachines.folderUse));
    expect(linkRepo).toHaveBeenCalledWith("p1", WEBSITE.path);
    expect(h.success).toHaveBeenCalledWith("website linked on this computer.");
    expect(h.ask).not.toHaveBeenCalled();
  });
});
