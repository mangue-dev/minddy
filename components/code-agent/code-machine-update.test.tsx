// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CodeCommandState, CodeDevice } from "@/lib/code-agent/remote";
import { CodeMachineUpdate } from "./code-machine-update";

const h = vi.hoisted(() => ({
  latest: "0.70.0",
  update: vi.fn<(deviceId: string) => Promise<CodeCommandState>>(),
  command: vi.fn<(commandId: string) => Promise<CodeCommandState>>(),
  toastError: vi.fn(),
}));
vi.mock("@/lib/code-sessions-api", () => ({ updateCodeRunnerApi: h.update, fetchCodeCommandApi: h.command }));
vi.mock("@/lib/code-agent/runner-version", async (original) => {
  const actual = await original<typeof import("@/lib/code-agent/runner-version")>();
  return {
    ...actual,
    latestRunnerVersion: () => h.latest,
    isMachineBehind: (version: string | null) => actual.isMachineBehind(version, h.latest),
  };
});
vi.mock("sonner", () => ({ toast: { error: h.toastError } }));

const RUNNER: CodeDevice = {
  id: "mini", kind: "runner", platform: "darwin", name: "Mac mini", icon: null, version: "0.60.0", clis: ["claude"],
  capabilities: {}, repoProjects: [], repoFolders: {}, repoPaths: {}, clones: true, seenAt: new Date().toISOString(),
  offlineAt: null, owner: null, sharedProjectIds: [],
};
const BEHIND = "Mac mini isn't up to date.";
const WAITING = "Mac mini updates once no conversation is running on it.";

let host: HTMLDivElement;
let root: Root;
let client: QueryClient;

const render = (device: CodeDevice | null = RUNNER) => act(async () => root.render(
  <QueryClientProvider client={client}>
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
      <TooltipProvider><CodeMachineUpdate device={device} /></TooltipProvider>
    </NextIntlClientProvider>
  </QueryClientProvider>,
));
const said = () => host.querySelector('[role="status"]')?.textContent ?? null;
const button = (name: string) => [...host.querySelectorAll("button")]
  .find((candidate) => (candidate.getAttribute("aria-label") ?? candidate.textContent) === name);
const click = (name: string) => act(async () => button(name)?.click());
/** Lets the next read of the update happen. */
const nextRead = () => act(async () => vi.advanceTimersByTimeAsync(5_100));

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  window.localStorage.clear();
  h.latest = "0.70.0";
  h.update.mockResolvedValue({ id: "c1", status: "pending", reason: null });
  h.command.mockResolvedValue({ id: "c1", status: "taken", reason: null });
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  client.clear();
  host.remove();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("the update of the computer chosen for a conversation (MIN-1352)", () => {
  it("is offered for the person's own runner that is behind, and for no other computer", async () => {
    await render();
    expect(said()).toBe(BEHIND);
    for (const device of [
      null,
      { ...RUNNER, version: "0.70.0" },
      { ...RUNNER, version: null },
      { ...RUNNER, kind: "desktop" as const },
      { ...RUNNER, owner: { id: "u2", name: "Camille", avatarUrl: null } as unknown as CodeDevice["owner"] },
    ]) {
      await render(device);
      expect(host.textContent).toBe("");
    }
  });

  it("says the update waits for the conversations, then goes once it is installed", async () => {
    await render();
    await click("Update");
    expect(h.update).toHaveBeenCalledExactlyOnceWith("mini");
    expect(said()).toBe(WAITING);
    expect(button("Update")).toBeUndefined();
    await nextRead();
    expect(said()).toBe(WAITING);
    h.command.mockResolvedValue({ id: "c1", status: "done", reason: null });
    await nextRead();
    expect(host.textContent).toBe("");
  });

  it("keeps following the update when the composer closes and opens again", async () => {
    await render();
    await click("Update");
    await render(null);
    await render();
    expect(said()).toBe(WAITING);
  });

  it("says why an update did not install, and offers it again", async () => {
    await render();
    await click("Update");
    h.command.mockResolvedValue({ id: "c1", status: "failed", reason: "failed" });
    await nextRead();
    expect(said()).toContain("The update didn't install on Mac mini.");
    await click("Update");
    expect(h.update).toHaveBeenCalledTimes(2);
    expect(said()).toBe(WAITING);
  });

  it("still offers the update when it could not be sent", async () => {
    h.update.mockRejectedValue(new Error("offline"));
    await render();
    await click("Update");
    expect(h.toastError).toHaveBeenCalledOnce();
    expect(said()).toBe(BEHIND);
    expect(button("Update")?.disabled).toBe(false);
  });

  it("stays closed for this version of minddy on that computer only", async () => {
    await render();
    await click("Dismiss");
    expect(host.textContent).toBe("");
    await render({ ...RUNNER, id: "vps", name: "Server" });
    expect(said()).toBe("Server isn't up to date.");
    h.latest = "0.71.0";
    await render();
    expect(said()).toBe(BEHIND);
  });
});
