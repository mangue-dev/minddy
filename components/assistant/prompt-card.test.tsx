// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { createTranslator, NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import de from "@/messages/de.json";
import messages from "@/messages/en.json";
import type { AssistantMessage, AssistantPageContext } from "@/lib/assistant-types";
import { buildAutoFixMessage } from "@/lib/code-agent/auto-fix-message";
import { buildShortIssuePrompt } from "@/lib/issue-prompt";
import { buildPullRequestFixPrompt } from "@/lib/pr-fix-prompt";
import { buildScratchpadPrompt } from "@/lib/scratchpad-prompt";
import type { ChecksSummary } from "@/lib/agent-api";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ChatMessage } from "./chat-message";
import { PromptPullRequestsContext, type PromptPullRequest } from "./prompt-card";

vi.mock("@/lib/projects-context", () => ({
  useProjects: () => ({ projects: [] }), useOptionalProjects: () => ({ projects: [] }),
}));
// The row asks the server for its label: here it says which record it opens.
vi.mock("@/components/mention-row", async (original) => ({
  ...await original<object>(),
  MentionRow: ({ type, id }: { type: string; id: string }) => <span data-record={`${type}/${id}`} />,
}));
vi.mock("./tool-call-display", () => ({ ToolCallList: () => null }));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const show = (content: string, context: AssistantPageContext | null = null, known: PromptPullRequest[] = []) => act(async () => root.render(
  <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages} now={new Date("2026-12-26T10:00:00Z")}>
    <TooltipProvider>
      <PromptPullRequestsContext value={known}>
        <ChatMessage message={{
          id: "m1", role: "user", content, context, metadata: {}, created_at: "2026-12-26T09:00:00.000Z",
        } as unknown as AssistantMessage} />
      </PromptPullRequestsContext>
    </TooltipProvider>
  </NextIntlClientProvider>,
));
const card = () => host.querySelector("[data-prompt-card]");
const records = () => [...host.querySelectorAll("[data-record]")].map((row) => row.getAttribute("data-record"));

const autoFix = buildAutoFixMessage({ reference: "#12", headSha: "0123456789abcdef", failed: 2, attempt: 1 });
const t = createTranslator({ locale: "en", messages });

describe("a message minddy wrote", () => {
  it("shows auto-fix as a card linking the conversation's pull request, its text on demand", async () => {
    await show(autoFix, null, [{ id: "pr-9", ref: "#9" }, { id: "pr-12", ref: "#12" }]);
    expect(card()?.textContent).toContain("2 checks failed");
    expect(card()?.textContent).toContain("Attempt 1 of 3");
    expect(records()).toEqual(["pull_request/pr-12"]);
    expect(host.textContent).not.toContain("End with the cause");

    const toggle = host.querySelector<HTMLButtonElement>("button[aria-expanded]")!;
    expect(toggle.getAttribute("aria-label")).toBe("Show the full message");
    await act(async () => toggle.click());
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(toggle.getAttribute("aria-controls")!)?.textContent).toBe(autoFix);
  });

  it("says what the security scan flagged, alone or next to a red CI", async () => {
    const findings = [{ path: "src/a.ts", kinds: ["injection" as const] }];
    const message = (failed: number) => buildAutoFixMessage({ reference: "#12", headSha: "0123456789abcdef", failed, attempt: 1, findings });
    await show(message(0));
    expect(card()?.textContent).toContain("Security: 1 file flagged");
    expect(card()?.textContent).not.toContain("check");
    await show(message(1));
    expect(card()?.textContent).toContain("1 check failed");
    expect(card()?.textContent).toContain("Security: 1 file flagged");
  });

  it("names the pull request in text when the conversation does not have it", async () => {
    await show(autoFix);
    expect(records()).toEqual([]);
    expect(card()?.textContent).toContain("#12");
  });

  it("names an issue once, on the card and not above it", async () => {
    const text = buildShortIssuePrompt({ identifier: "MIN-42" }, "implement");
    await show(text, { projectId: "p1", issueId: "i42", issueIdentifier: "MIN-42", issueTitle: "Fix the login" });
    expect(card()?.textContent).toContain("Implement the issue");
    expect(records()).toEqual(["issue/i42"]);
    expect(host.textContent).not.toContain("Fix the login");
  });

  it("shows the person's own request in full", async () => {
    await show(buildShortIssuePrompt({ identifier: "MIN-42" }, "custom", { request: "Only rename the field." }));
    expect(card()?.textContent).toContain("Only rename the field.");
  });

  it("lists what blocks a pull request, and says how much it leaves out", async () => {
    const checks = {
      state: "failure", checks: Array.from({ length: 8 }, (_, i) => ({ name: `Check ${i}`, state: "failure", description: null })),
    } as unknown as ChecksSummary;
    await show(buildPullRequestFixPrompt({ number: 12, title: "Faster board", url: "https://example.com", base: "main", head: "b" }, checks));
    expect(card()?.querySelectorAll("li")).toHaveLength(7);
    expect(card()?.textContent).toContain("2 more");
    expect(card()?.textContent).toMatch(/Faster board.*#12/);
  });

  it("shows the notebook's tasks", async () => {
    await show(buildScratchpadPrompt("- [ ] Call the bank\n- [x] Book the train"));
    expect(card()?.textContent).toContain("Call the bank");
    expect(card()?.querySelectorAll("li")).toHaveLength(2);
  });

  it.each([
    ["Split into sub-issues", t("IssueUI.splitWithNumoPrompt", { identifier: "MIN-42" })],
    ["Promote to issue", t("Pages.promotePrompt", { note: "Call the bank", page: "Errands" })],
    ["Promote to issue", t("Pages.promotePagePrompt", { page: "Errands" })],
    ["Update the filters", t("Board.aiFilterPrompt", { wish: "only mine" })],
    ["Set up the view", t("Board.aiBuildViewPrompt", { name: "Mine", description: "only mine" })],
    ["Create PR", t("CodeAgent.createPullRequestMessage")],
  ])("shows a button's request as “%s”", async (title, text) => {
    await show(text);
    expect(card()?.querySelector("p")?.textContent).toBe(title);
  });
});

describe("the person's own message", () => {
  it.each([
    ["a sentence", "Fix the failing checks of #12"],
    ["a prompt they added to", `${autoFix}\n\nAnd tell me why.`],
    ["a button's request in another language", createTranslator({ locale: "de", messages: de })("Board.aiFilterPrompt", { wish: "nur meine" })],
  ])("stays a bubble: %s", async (_, text) => {
    await show(text);
    expect(card()).toBeNull();
  });
});
