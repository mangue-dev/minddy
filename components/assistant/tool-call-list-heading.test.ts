// @vitest-environment jsdom

import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToolCallList } from "@/components/assistant/tool-call-display";
import type { ToolCallItem } from "@/lib/tool-call-view";
import enMessages from "@/messages/en.json";

vi.mock("@/components/assistant/seed-proposal-card", () => ({ SeedProposalCard: () => null }));

const messages = enMessages;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function render(children: ReactNode) {
  await act(async () => root.render(createElement(NextIntlClientProvider, {
    locale: "en",
    messages,
    timeZone: "UTC",
    children,
  })));
}

const call = (id: string, name: string, over: Partial<ToolCallItem> = {}): ToolCallItem => ({
  id,
  name,
  arguments: "{}",
  status: "complete",
  success: true,
  result: {},
  ...over,
});

describe("heading of a group of actions outside a work step", () => {
  it("names the running action and shimmers, then summarizes what the group did", async () => {
    const items = [
      call("1", "list_issues", { result: { issues: [] } }),
      call("2", "update_issues", { status: "running", result: undefined }),
    ];
    await render(createElement(ToolCallList, { items }));
    const heading = container.querySelector("button")!;
    expect(heading.textContent).toBe("Updating 1 issue…");
    expect(heading.querySelector(".text-shimmer")).not.toBeNull();
    expect(heading.querySelector("[data-orb]")?.getAttribute("data-orb")).toBe("working");

    await render(createElement(ToolCallList, { items: [items[0], call("2", "update_issues")] }));
    expect(container.querySelector("button")!.textContent).toBe("1 lookup, 1 update");
    expect(container.querySelector(".text-shimmer")).toBeNull();
    expect(container.querySelector("[data-orb]")).toBeNull();
  });

  it.each([
    ["list_issues", "searching"],
    ["web_search", "searching"],
    ["create_issue", "working"],
    ["compact_context", "compacting"],
  ])("draws a running %s as %s", async (name, state) => {
    await render(createElement(ToolCallList, { items: [call("1", name, { status: "running", result: undefined })] }));
    expect(container.querySelector("[data-orb]")?.getAttribute("data-orb")).toBe(state);
  });

  it("never turns the heading red when the last action failed, folded or open", async () => {
    const items = [call("1", "list_issues", { result: { issues: [] } }), call("2", "update_issues", { success: false })];
    await render(createElement(ToolCallList, { items }));
    const heading = container.querySelector("button")!;
    expect(heading.textContent).toBe("1 lookup, 1 update, 1 failure");
    expect(heading.className).not.toContain("text-destructive");

    await act(async () => heading.click());
    expect(container.querySelector("button")!.className).not.toContain("text-destructive");
    expect(container.querySelector(".text-destructive")).not.toBeNull();
  });
});
