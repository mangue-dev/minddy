// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import messages from "@/messages/en.json";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { MY_CODE_SESSIONS_KEY } from "@/lib/query-keys";
import { CodePullRequestButton } from "./code-pull-request-button";

const calls = vi.hoisted(() => ({
  autoFix: vi.fn(), maintain: vi.fn(async () => {}), read: [] as string[][],
  merge: {} as Record<string, unknown>,
}));
vi.mock("@/components/app-link", () => ({ default: (props: React.ComponentProps<"a">) => <a {...props} /> }));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/code-sessions-api", async (original) => ({
  ...(await original<typeof import("@/lib/code-sessions-api")>()), setCodeAutoFixApi: calls.autoFix,
}));
vi.mock("@/lib/agent-api", async (original) => ({
  ...(await original<typeof import("@/lib/agent-api")>()), maintainPullRequestApi: calls.maintain,
}));
vi.mock("@/lib/use-pull-request-queries", () => ({
  usePullRequestReadinessBatchQuery: (ids: string[]) => { calls.read.push(ids); return calls.merge; },
}));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let client: QueryClient;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  calls.read.length = 0;
  calls.autoFix.mockReset();
  calls.maintain.mockClear();
  calls.merge = { readinessByPrId: { pr: { mergeAllowed: false, state: "checks_running" } }, loading: false, error: false, unavailablePrIds: new Set(),
    mergeFlowByPrId: { pr: { active: false, autoMergeAllowed: true, canWrite: true } } };
  client = new QueryClient();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function render(overrides: Partial<CodeSession> = {}) {
  const session = { id: "s", pullRequestId: "pr", pullRequestRef: "#7", pullRequestState: "open", autoFix: "off",
    owner: { id: "me" }, ...overrides } as unknown as CodeSession & { pullRequestId: string };
  await act(async () => root.render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={messages}><TooltipProvider><CodePullRequestButton session={session} /></TooltipProvider></NextIntlClientProvider>
    </QueryClientProvider>,
  ));
}
const chevron = () => host.querySelector<HTMLButtonElement>("button[aria-haspopup=menu]");
const option = (name: string) => [...document.querySelectorAll<HTMLElement>("[role=menuitemcheckbox]")]
  .find((item) => item.textContent?.startsWith(name))!;
async function openMenu() {
  await act(async () => {
    chevron()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  });
}

it("keeps the pull request a link, alone once it is merged or for someone else's conversation", async () => {
  await render();
  expect(host.querySelector("a")!.getAttribute("href")).toContain("pr");
  expect(chevron()).not.toBeNull();
  await render({ pullRequestState: "merged" });
  expect([host.querySelector("a")!.textContent, chevron()]).toEqual(["Pull request #7", null]);
  await render({ owner: { id: "someone" } as CodeSession["owner"] });
  expect(chevron()).toBeNull();
});

it("shows the readiness of an open pull request after its number, and reads a draft's only for its menu", async () => {
  await render();
  expect(host.querySelector("a [aria-label]")!.getAttribute("aria-label")).toBe(messages.PullRequests.readinessChecksRunning);
  calls.read.length = 0;
  await render({ pullRequestState: "draft" });
  expect(host.querySelector("a [aria-label]")).toBeNull();
  expect(calls.read.every((ids) => ids.length === 0)).toBe(true);
  await openMenu();
  expect(calls.read.at(-1)).toEqual(["pr"]);
});

it("turns both options on from the menu, which stays open", async () => {
  calls.autoFix.mockResolvedValue({ autoFix: "on" });
  client.setQueryData(MY_CODE_SESSIONS_KEY, [{ id: "s", autoFix: "off" }]);
  await render();
  await openMenu();
  await act(async () => option("Auto-fix").click());
  expect(calls.autoFix).toHaveBeenCalledWith("s", true);
  expect(client.getQueryData(MY_CODE_SESSIONS_KEY)).toEqual([{ id: "s", autoFix: "on" }]);
  await act(async () => option("Auto-merge").click());
  expect(calls.maintain).toHaveBeenCalledWith("pr", "enable_auto_merge");
});

it("says why auto-merge can't be set, and that auto-fix stopped", async () => {
  calls.merge.readinessByPrId = { pr: { mergeAllowed: true, state: "ready" } };
  calls.autoFix.mockResolvedValue({ autoFix: "on" });
  await render({ autoFix: "stopped" });
  await openMenu();
  expect(option("Auto-merge").getAttribute("aria-disabled")).toBe("true");
  expect(option("Auto-merge").textContent).toContain("Ready to merge now.");
  expect(option("Auto-fix").getAttribute("aria-checked")).toBe("false");
  expect(option("Auto-fix").textContent).toContain("Stopped after 3 fixes");
  await act(async () => option("Auto-fix").click());
  expect(calls.autoFix).toHaveBeenCalledWith("s", true);
});
