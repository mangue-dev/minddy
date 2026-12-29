// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import messages from "@/messages/en.json";
import type { CodeSessionPullRequest } from "@/lib/code-agent/sessions";
import { MY_CODE_SESSIONS_KEY } from "@/lib/query-keys";
import { CodePullRequestButton } from "./code-pull-request-button";
import { CodePullRequestsButton } from "./code-pull-requests-button";

const calls = vi.hoisted(() => ({
  autoFix: vi.fn(), maintain: vi.fn(async () => {}), showAutoMerge: vi.fn(async () => {}), read: [] as string[][],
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
  showAutoMerge: calls.showAutoMerge,
  usePullRequestReadinessBatchQuery: (ids: string[]) => { calls.read.push(ids); return calls.merge; },
}));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let client: QueryClient;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  calls.read.length = 0;
  calls.autoFix.mockReset();
  calls.maintain.mockReset().mockResolvedValue(undefined);
  calls.showAutoMerge.mockClear();
  calls.merge = { readinessByPrId: { pr: { mergeAllowed: false, state: "checks_running" }, second: { mergeAllowed: false, state: "checks_running" } },
    loading: false, error: false, unavailablePrIds: new Set(),
    mergeFlowByPrId: { pr: { active: false, autoMergeAllowed: true, canWrite: true }, second: { active: true, autoMergeAllowed: true, canWrite: true } } };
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

const show = (node: React.ReactNode) => act(async () => root.render(
  <QueryClientProvider client={client}>
    <NextIntlClientProvider locale="en" messages={messages}><TooltipProvider>{node}</TooltipProvider></NextIntlClientProvider>
  </QueryClientProvider>,
));
const pr: CodeSessionPullRequest = { id: "pr", ref: "#7", state: "open", branch: "fix-login", autoFix: "off" };
const session = (owner = "me") => ({ id: "s", owner: { id: owner, name: "Someone", avatarSeed: null } });
const render = (overrides: Partial<CodeSessionPullRequest> = {}, owner?: string) =>
  show(<CodePullRequestButton session={session(owner)} pullRequest={{ ...pr, ...overrides }} />);
const chevron = () => host.querySelector<HTMLButtonElement>("button[aria-haspopup=menu]");
const option = (name: string) => [...document.querySelectorAll<HTMLElement>("[role=menuitemcheckbox]")]
  .find((item) => item.textContent?.startsWith(name))!;
const openMenu = (trigger = chevron()!) => act(async () => {
  trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
});

it("keeps the pull request a link, alone once it is merged or for someone else's conversation", async () => {
  await render();
  expect(host.querySelector("a")!.getAttribute("href")).toContain("pr");
  expect(chevron()).not.toBeNull();
  await render({ state: "merged" });
  expect([host.querySelector("a")!.textContent, chevron()]).toEqual(["Pull request #7", null]);
  await render({}, "someone");
  expect(chevron()).toBeNull();
});

it("shows the readiness of an open pull request after its number, and reads a draft's before its menu opens", async () => {
  await render();
  expect(host.querySelector("a [aria-label]")!.getAttribute("aria-label")).toBe(messages.PullRequests.readinessChecksRunning);
  calls.read.length = 0;
  await render({ state: "draft" });
  expect(host.querySelector("a [aria-label]")).toBeNull();
  expect(calls.read.at(-1)).toEqual(["pr"]);
});

it("turns both options on from the menu, which stays open", async () => {
  const pullRequests = [{ ...pr, autoFix: "on" }];
  calls.autoFix.mockResolvedValue({ pullRequests });
  client.setQueryData(MY_CODE_SESSIONS_KEY, [{ id: "s", pullRequests: [pr] }]);
  await render();
  await openMenu();
  await act(async () => option("Auto-fix").click());
  expect(calls.autoFix).toHaveBeenCalledWith("s", "pr", true);
  expect(client.getQueryData(MY_CODE_SESSIONS_KEY)).toEqual([{ id: "s", pullRequests }]);
  await act(async () => option("Auto-merge").click());
  expect(calls.maintain).toHaveBeenCalledWith("pr", "enable_auto_merge");
});

it("shows both options as chosen before the answer, and takes them back when it fails", async () => {
  let fail = (_error: Error) => {};
  calls.autoFix.mockReturnValue(new Promise((_, reject) => { fail = reject; }));
  calls.maintain.mockRejectedValue(new Error("refused"));
  client.setQueryData(MY_CODE_SESSIONS_KEY, [{ id: "s", pullRequests: [pr] }]);
  const shown = () => client.getQueryData<{ pullRequests: CodeSessionPullRequest[] }[]>(MY_CODE_SESSIONS_KEY)![0].pullRequests[0].autoFix;
  await render();
  await openMenu();
  await act(async () => option("Auto-fix").click());
  expect(shown()).toBe("on");
  await act(async () => fail(new Error("down")));
  expect(shown()).toBe("off");
  await act(async () => option("Auto-merge").click());
  expect(calls.showAutoMerge.mock.calls.map((call) => (call as unknown[]).slice(1))).toEqual([["pr", true], ["pr", false]]);
});

it("says why auto-merge can't be set, and that auto-fix stopped", async () => {
  calls.merge.readinessByPrId = { pr: { mergeAllowed: true, state: "ready" } };
  calls.autoFix.mockResolvedValue({ pullRequests: [{ ...pr, autoFix: "on" }] });
  await render({ autoFix: "stopped" });
  await openMenu();
  expect(option("Auto-merge").getAttribute("aria-disabled")).toBe("true");
  expect(option("Auto-merge").textContent).toContain("Ready to merge now.");
  expect(option("Auto-fix").getAttribute("aria-checked")).toBe("false");
  expect(option("Auto-fix").textContent).toContain("Stopped after 3 fixes");
  await act(async () => option("Auto-fix").click());
  expect(calls.autoFix).toHaveBeenCalledWith("s", "pr", true);
});

/** The button of a conversation that has several (MIN-1307). */
const several: CodeSessionPullRequest[] = [pr,
  { id: "second", ref: "#9", state: "open", branch: "fix-logout", autoFix: "on" },
  { id: "old", ref: "#5", state: "merged", branch: null, autoFix: "off" }];
const openList = async (owner?: string) => {
  await show(<CodePullRequestsButton session={{ ...session(owner), pullRequests: several }} />);
  expect(host.querySelector("button span:not([aria-hidden])")!.textContent).toBe("3 pull requests");
  await act(async () => host.querySelector("button")!.click());
};
const options = (ref: string) => document.querySelector<HTMLButtonElement>(`button[aria-label='Options for ${ref}']`);

it("lists several pull requests under their count, where the open ones stand read beforehand", async () => {
  await show(<CodePullRequestsButton session={{ ...session(), pullRequests: several }} />);
  expect(calls.read.at(-1)).toEqual(["pr", "second"]);
  await openList();
  expect(calls.read.at(-1)).toEqual(["pr", "second"]);
  const links = [...document.querySelectorAll<HTMLAnchorElement>("li a")];
  expect(links.map((link) => link.textContent)).toEqual(["#7fix-loginOpen", "#9fix-logoutOpen", "#5Merged"]);
  expect(links[1].getAttribute("href")).toContain("second");
  expect([options("#7"), options("#9"), options("#5")].map(Boolean)).toEqual([true, true, false]);
});

it("sets each pull request's options on its own, with the list still open", async () => {
  calls.autoFix.mockResolvedValue({ pullRequests: several });
  await openList();
  await openMenu(options("#9")!);
  expect(["Auto-merge", "Auto-fix"].map((name) => option(name).getAttribute("aria-checked"))).toEqual(["true", "true"]);
  await act(async () => option("Auto-merge").click());
  expect(calls.maintain).toHaveBeenCalledWith("second", "disable_auto_merge");
  await act(async () => option("Auto-fix").click());
  expect(calls.autoFix).toHaveBeenCalledWith("s", "second", false);
  expect(document.querySelectorAll("li")).toHaveLength(3);
});

it("leaves the options out for someone else's conversation", async () => {
  await openList("someone");
  expect(document.querySelectorAll("li")).toHaveLength(3);
  expect(options("#7")).toBeNull();
});
