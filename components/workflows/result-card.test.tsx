// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import messages from "@/messages/en.json";
import { resultRecordId } from "@/lib/workflows/result-actions";
import type { WorkflowResult } from "@/lib/workflows/result";
import { ResultCard } from "./result-card";

const h = vi.hoisted(() => ({
  labels: new Map<string, string | null>(),
  createIssue: vi.fn(async (_projectId: string, _input: Record<string, unknown>) => ({})),
  routines: [] as Array<Record<string, unknown>>,
  owner: "me",
  start: vi.fn(),
}));

vi.mock("@/lib/mention-resolution", () => ({
  useResolvedMentionLabel: (_kind: string, id: string) => (h.labels.has(id) ? h.labels.get(id) : null),
  refreshResolvedMention: async (_kind: string, id: string) => ({ label: h.labels.get(id) ?? null }),
}));
vi.mock("@/lib/issues-api", () => ({ createIssueApi: h.createIssue }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/code-agent/use-code-projects", () => ({
  useCodeProjectChoices: () => ({ writable: [{ id: "p1", name: "Website", owner_id: h.owner }] }),
}));
vi.mock("@/lib/use-routines-query", () => ({ useRoutinesQuery: () => ({ routines: h.routines, loading: false }) }));
vi.mock("@/lib/workflows-api", () => ({ fetchProjectWorkflowsApi: async () => [], undoWorkflowApi: vi.fn() }));
vi.mock("@/lib/assistant-panel-context", () => ({ useAssistantPanelActions: () => ({ open: vi.fn() }) }));
vi.mock("@/components/code-agent/code-thread-context", () => ({
  useCodeThread: () => ({
    conversation: { sessionId: "s1", projectId: "p1", routineId: null, request: "Dark mode", startWorkflow: h.start },
  }),
}));
vi.mock("@/components/mention-links", () => ({ useMentionLinks: () => null }));
vi.mock("@/components/mention-row", () => ({
  MentionRow: ({ type, id }: { type: string; id: string }) => <span data-record={type}>{id}</span>, RecordRow: () => null,
}));
vi.mock("@/components/markdown", () => ({ Markdown: ({ children }: { children: ReactNode }) => <p>{children}</p> }));
vi.mock("./workflow-dialog", () => ({ WorkflowDialog: () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const result: WorkflowResult = {
  type: "Opinion", conclusion: "Worth doing, smaller", workflow: "security-review",
  blocks: [{ type: "arguments", items: [{ sign: "proposal", title: "Start with the board" }] }],
};
const ISSUE = resultRecordId("s1", "call", "issue");
const SECOND = resultRecordId("s1", "call", "issue", 1);

let host: HTMLDivElement;
let root: Root;
async function render() {
  await act(async () => root.render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
        <ResultCard callId="call" result={result} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  ));
}
const buttons = () => [...host.querySelectorAll("button")].map((button) => button.textContent);
const press = async (label: string) => {
  await act(async () => [...host.querySelectorAll("button")].find((button) => button.textContent === label)!.click());
};

beforeEach(() => {
  h.labels.clear();
  h.createIssue.mockReset().mockResolvedValue({});
  h.routines = [];
  h.owner = "me";
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe("ResultCard", () => {
  it("creates the issue under the id every reader of the card looks for, then shows it instead of the button", async () => {
    await render();
    expect(buttons()).toEqual(["Create the issue", "Save as a page", "Repeat every month"]);
    await press("Create the issue");
    expect(h.createIssue).toHaveBeenCalledWith("p1", {
      id: ISSUE, title: "Worth doing, smaller", description: "- **Suggestion** Start with the board",
    });
    h.labels.set(ISSUE, "WEB-4");
    await render();
    expect(buttons()).not.toContain("Create the issue");
    expect(host.querySelector('[data-record="issue"]')?.textContent).toBe(ISSUE);
  });

  it("makes another issue when the first one is in the trash", async () => {
    h.createIssue.mockRejectedValueOnce(new Error("exists"));
    await render();
    await press("Create the issue");
    expect(h.createIssue.mock.calls.map(([, input]) => input.id)).toEqual([ISSUE, SECOND]);
  });

  it("offers a routine to the project's owner, until one follows the workflow", async () => {
    h.routines = [{ id: "r", project_id: "p1", workflow: { id: "security-review" } }];
    await render();
    expect(buttons()).not.toContain("Repeat every month");
    h.routines = [];
    h.owner = "someone";
    await render();
    expect(buttons()).toEqual(["Create the issue", "Save as a page"]);
  });
});
