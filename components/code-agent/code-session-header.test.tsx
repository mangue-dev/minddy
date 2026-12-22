// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import messages from "@/messages/en.json";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { CodeSessionHeader } from "./code-session-header";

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

async function render(id: string | null, title: string | null = null) {
  const session = id ? { id, title, cli: "claude", pullRequestId: null } as unknown as CodeSession : null;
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
