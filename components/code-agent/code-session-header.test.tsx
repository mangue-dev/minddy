// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import messages from "@/messages/en.json";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { CodeSessionHeader } from "./code-session-header";

vi.mock("@/components/app-link", () => ({ default: (props: React.ComponentProps<"a">) => <a {...props} /> }));
vi.mock("@/components/code-agent/code-pull-request-button", () => ({ CodePullRequestButton: () => <a data-lead>#7</a> }));
vi.mock("@/components/navigation-context-actions", () => ({ useNavigationContextActions: () => [] }));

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

async function render(id: string | null, title: string | null = null, overrides: Partial<CodeSession> = {}) {
  const session = id ? { id, title, cli: "claude", pullRequestId: null, pullRequests: [], ...overrides } as unknown as CodeSession : null;
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <TooltipProvider><CodeSessionHeader session={session} actions={[]} /></TooltipProvider>
    </NextIntlClientProvider>,
  ));
}
const header = () => host.querySelector(".app-content-header");
const written = () => host.querySelector("h1 .title-write")?.textContent ?? null;

it("stays in place without a conversation, and writes the title when it comes", async () => {
  await render(null);
  const bar = header();
  expect(bar).not.toBeNull();
  expect(bar!.textContent).toBe("");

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

it("lists the other pull requests beside the one it leads with (MIN-1307)", async () => {
  const lead = { id: "pr-7", ref: "#7", state: "open", branch: "fix-login" } as const;
  await render("a", "Fix the login page", { pullRequestId: lead.id, pullRequests: [lead] });
  expect(host.querySelector("[data-lead]")).not.toBeNull();
  expect(host.querySelector("[aria-label$='other pull request']")).toBeNull();

  await render("a", "Fix the login page", { pullRequestId: lead.id, pullRequests: [
    lead, { id: "pr-9", ref: "#9", state: "draft", branch: "fix-logout" }, { id: "pr-5", ref: "#5", state: "merged", branch: null },
  ] });
  const others = host.querySelector<HTMLButtonElement>("[aria-label='2 other pull requests']")!;
  expect(others.textContent).toBe("+2");
  await act(async () => { others.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
  const items = [...document.querySelectorAll<HTMLAnchorElement>("a[role=menuitem]")];
  expect(items.map((item) => item.textContent)).toEqual(["#9fix-logoutDraft", "#5Merged"]);
  expect(items[0].getAttribute("href")).toContain("pr-9");
});
