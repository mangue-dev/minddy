// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { AssistantMessage } from "@/lib/assistant-types";
import messages from "@/messages/en.json";
import { ChatMessage } from "./chat-message";

vi.mock("@/lib/projects-context", () => ({
  useProjects: () => ({ projects: [] }), useOptionalProjects: () => ({ projects: [] }),
}));

it.each(["user", "assistant"])("shows the equations of a message, and its prices as text (%s)", (role) => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
      <TooltipProvider>
        <ChatMessage message={{
          id: "m1", role, content: "Is $x_1$ worth $5 or $10?\n\n\\[\ny\n+ 1\n\\]", context: null,
          metadata: {}, created_at: "2026-12-30T09:00:00.000Z",
        } as unknown as AssistantMessage} />
      </TooltipProvider>
    </NextIntlClientProvider>,
  );
  expect([...host.querySelectorAll<HTMLElement>(".page-math")].map((math) => [math.dataset.type, math.dataset.latex]))
    .toEqual([["inline-math", "x_1"], ["block-math", "y\n+ 1"]]);
  expect(host.textContent).toContain("worth $5 or $10?");
});
