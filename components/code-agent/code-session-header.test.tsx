// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import messages from "@/messages/en.json";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { CodeSessionHeader } from "./code-session-header";

const h = vi.hoisted(() => ({ activity: [] as object[] }));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/code-sessions-api", () => ({ fetchCodeActivity: async () => h.activity, markCodeSessionReadApi: vi.fn() }));
vi.mock("@/components/app-link", () => ({ default: (props: React.ComponentProps<"a">) => <a {...props} /> }));
vi.mock("@/components/code-agent/code-pull-request-button", () => ({ CodePullRequestButton: () => <a data-one /> }));
vi.mock("@/components/code-agent/code-pull-requests-button", () => ({ CodePullRequestsButton: () => <a data-several /> }));
vi.mock("@/components/navigation-context-actions", () => ({ useNavigationContextActions: () => [] }));

const slot = vi.fn();
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let client: QueryClient;
beforeEach(() => {
  h.activity = [];
  client = new QueryClient();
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

async function render(id: string | null, title: string | null = null, overrides: Partial<CodeSession> = {},
  actions: ContextMenuAction[] = []) {
  const session = id ? { id, title, cli: "claude", pullRequests: [], ...overrides } as unknown as CodeSession : null;
  await act(async () => root.render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <TooltipProvider><CodeSessionHeader session={session} actions={actions} pullRequestSlotRef={slot} /></TooltipProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  ));
}
const header = () => host.querySelector(".app-content-header");
const written = () => host.querySelector("h1 .title-write")?.textContent ?? null;

it("stays in place without a conversation, and writes the title when it comes", async () => {
  await render(null);
  const bar = header();
  expect(bar).not.toBeNull();
  expect(bar!.querySelector("h1")).toBeNull();

  await render("a", "Fix the login page");
  expect(header()).toBe(bar);
  expect(written()).toBe("Fix the login page");
  // A refresh of the same conversation does not stop the writing.
  await render("a", "Fix the login page");
  expect(written()).toBe("Fix the login page");
});

it("writes a renamed title, and shows another conversation's at once", async () => {
  await render("a", "Fix the login page");
  expect(host.querySelector("h1")!.textContent).toBe("Fix the login page");
  expect(written()).toBeNull();
  await render("a", "Login redirect loop");
  expect(written()).toBe("Login redirect loop");
  await render("b", "Add a dark theme");
  expect(host.querySelector("h1")!.textContent).toBe("Add a dark theme");
  expect(written()).toBeNull();
});

it("lends the place of the pull request only while the conversation has none (MIN-1319)", async () => {
  slot.mockClear();
  await render(null);
  expect(slot).not.toHaveBeenCalled();
  await render("a", "Fix the login page");
  expect(slot.mock.lastCall?.[0]).toBeInstanceOf(HTMLElement);
  await render("a", "Fix the login page", {
    pullRequests: [{ id: "pr-7", ref: "#7", state: "merged", branch: "fix-login", autoFix: "off" }],
  });
  expect(slot.mock.lastCall?.[0]).toBeNull();
});

it("shows the only pull request itself, and several under one button (MIN-1307)", async () => {
  const lead = { id: "pr-7", ref: "#7", state: "open", branch: "fix-login", autoFix: "off" } as const;
  const shown = () => [host.querySelector("[data-one]"), host.querySelector("[data-several]")].map(Boolean);
  await render("a", "Fix the login page");
  expect(shown()).toEqual([false, false]);
  await render("a", "Fix the login page", { pullRequests: [lead] });
  expect(shown()).toEqual([true, false]);
  await render("a", "Fix the login page", { pullRequests: [lead, { ...lead, id: "pr-9", ref: "#9" }] });
  expect(shown()).toEqual([false, true]);
});

it("marks the menu that leads to a side chat which ended or asks something unseen (MIN-1279)", async () => {
  const dot = () => host.querySelector('button[aria-label="Conversation actions"] [class*="rounded-full"]');
  h.activity = [{ id: "side", status: "idle", unread: true, sideChatOf: "a" }];
  await render("a", "Fix the login page");
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  expect(dot()).not.toBeNull();
  await render("b", "Add a dark theme");
  expect(dot()).toBeNull();
});

it("renames the conversation on a double click on its title, where renaming is offered", async () => {
  const onSelect = vi.fn();
  const doubleClick = () => act(async () => {
    host.querySelector("h1 span span")!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  });
  await render("a", "Fix the login page");
  await doubleClick();
  await render("a", "Fix the login page", {}, [{ id: "code-session-rename", label: "Rename", icon: null, onSelect }]);
  await doubleClick();
  expect(onSelect).toHaveBeenCalledTimes(1);
});
