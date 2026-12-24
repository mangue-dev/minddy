// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { CodeSession } from "@/lib/code-agent/sessions";
import type { CodeSessionArrangement } from "@/lib/code-agent/session-groups";
import type { Project } from "@/lib/types";
import messages from "@/messages/en.json";
import { AgentsSessionList } from "./agents-session-list";

vi.mock("@/components/code-agent/code-session-row", () => ({
  CodeSessionRow: ({ session }: { session: CodeSession }) => <span>{session.title}</span>,
}));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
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

const DAY = 86_400_000;
const session = (title: string, projectId: string, status: CodeSession["status"], age: number) => {
  const at = new Date(Date.now() - age).toISOString();
  return { id: title, title, projectId, status, heartbeatAt: at, updatedAt: at } as CodeSession;
};
const sessions = [
  session("Working", "p1", "running", 0), session("Recent", "p2", "idle", 4 * DAY), session("Old", "p1", "idle", 90 * DAY),
];
const projects = [{ id: "p1", name: "Website" }, { id: "p2", name: "Mobile app" }] as Project[];

it.each<[CodeSessionArrangement, [string, string[]][]]>([
  ["status", [["Running", ["Working"]], ["Inactive", ["Recent", "Old"]]]],
  ["date", [["Today", ["Working"]], ["Last 7 days", ["Recent"]], ["Older", ["Old"]]]],
  ["project", [["Website", ["Working", "Old"]], ["Mobile app", ["Recent"]]]],
])("puts the conversations under their %s", async (arrangement, expected) => {
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <AgentsSessionList sessions={sessions} arrangement={arrangement} failed={false} filtered={false}
        projects={projects} activeId={null} onOpen={() => {}} />
    </NextIntlClientProvider>,
  ));
  expect([...host.querySelectorAll("section")].map((group) => [
    group.querySelector("h2")!.textContent, [...group.querySelectorAll("li")].map((row) => row.textContent),
  ])).toEqual(expected);
});

it("puts every pinned conversation above the groups, out of its own", async () => {
  const pinned = Array.from({ length: 7 }, (_, index) =>
    ({ ...session(`Pin ${index}`, "p1", "idle", 90 * DAY), pinnedAt: new Date().toISOString() }));
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <AgentsSessionList sessions={[...sessions, ...pinned]} arrangement="status" failed={false} filtered={false}
        projects={projects} activeId={null} onOpen={() => {}} />
    </NextIntlClientProvider>,
  ));
  expect([...host.querySelectorAll("section")].map((group) => [
    group.querySelector("h2")!.textContent, group.querySelectorAll("li").length,
  ])).toEqual([["Pinned", 7], ["Running", 1], ["Inactive", 2]]);
});

it("shows six conversations of a group until the rest is asked for, and every match of a filter", async () => {
  const many = Array.from({ length: 9 }, (_, index) => session(`Chat ${index}`, "p1", "idle", 0));
  const show = (filtered: boolean, arrangement: CodeSessionArrangement) => act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <AgentsSessionList sessions={many} arrangement={arrangement} failed={false} filtered={filtered}
        projects={projects} activeId={null} onOpen={() => {}} />
    </NextIntlClientProvider>,
  ));
  const rows = () => host.querySelectorAll("li").length;
  for (const arrangement of ["status", "date", "project"] as const) {
    await show(false, arrangement);
    expect(rows()).toBe(6);
  }
  await show(true, "project");
  expect(rows()).toBe(9);
  await show(false, "project");
  const more = [...host.querySelectorAll("button")].find((button) => button.textContent === "Show more")!;
  await act(async () => more.click());
  expect(rows()).toBe(9);
  expect(host.textContent).not.toContain("Show more");
  // Each arrangement opens its own groups.
  await show(false, "date");
  expect(rows()).toBe(6);
});
