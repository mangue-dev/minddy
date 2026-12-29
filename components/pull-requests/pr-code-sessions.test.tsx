// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CodeAutoFix, CodeSession } from "@/lib/code-agent/sessions";
import type { PullRequestState } from "@/lib/pull-request-contract";
import messages from "@/messages/en.json";
import { PrCodeSessions } from "./pr-code-sessions";

vi.mock("@/components/mention-hover", () => ({ MentionHover: ({ children }: { children: React.ReactNode }) => children }));

const session = (id: string, autoFix: CodeAutoFix = "off", state: PullRequestState = "open") => ({
  id, title: id, projectId: "p1", cli: "claude", status: "idle", heartbeatAt: null, updatedAt: "2026-12-20T10:00:00Z",
  pinnedAt: null, unread: false, owner: { id: "me", name: "Camille", avatarSeed: null },
  // It may watch another of its pull requests, which says nothing of this one.
  pullRequests: [{ id: "other", ref: "#8", state: "open", branch: "b", autoFix: "on" }, { id: "pr", ref: "#7", state, branch: "a", autoFix }],
}) as unknown as CodeSession;

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
const onOpen = vi.fn();
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  onOpen.mockClear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});
const show = (sessions: CodeSession[] | undefined) => act(async () => root.render(
  <NextIntlClientProvider locale="en" messages={messages}><TooltipProvider>
    <PrCodeSessions prId="pr" sessions={sessions} onOpen={onOpen} />
  </TooltipProvider></NextIntlClientProvider>,
));
const rows = () => [...host.querySelectorAll<HTMLElement>("[data-code-session]")];
const watching = () => rows().filter((row) => row.textContent?.includes(messages.CodeAgent.watchesPullRequest))
  .map((row) => row.dataset.codeSession);

it("puts the conversation that watches the pull request first, and opens the one clicked", async () => {
  await show([session("latest"), session("watcher", "on"), session("gave-up", "stopped")]);
  expect(rows().map((row) => row.dataset.codeSession)).toEqual(["watcher", "latest", "gave-up"]);
  expect(watching()).toEqual(["watcher"]);
  await act(async () => rows()[1].click());
  expect(onOpen).toHaveBeenCalledExactlyOnceWith("latest");
});

it("says nothing of a watch once the pull request is merged", async () => {
  await show([session("watcher", "on", "merged")]);
  expect(rows()).toHaveLength(1);
  expect(watching()).toEqual([]);
});

it("is absent without a conversation, and shows five of them until asked for more", async () => {
  await show(undefined);
  expect(host.textContent).toBe("");
  await show([]);
  expect(host.textContent).toBe("");
  await show(["1", "2", "3", "4", "5", "6"].map((id) => session(id)));
  expect(rows()).toHaveLength(5);
  await act(async () => [...host.querySelectorAll("button")].find((button) => button.textContent === messages.Common.showMore)!.click());
  expect(rows()).toHaveLength(6);
});
