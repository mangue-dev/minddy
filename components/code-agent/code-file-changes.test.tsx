// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CodeFileChange } from "@/lib/code-agent/to-assistant-messages";
import { CodeFileChanges } from "./code-file-changes";

// The diff renderer draws in a Shadow DOM jsdom does not paint: the card's behavior is under test.
vi.mock("@/components/code-agent/code-file-diff", () => ({
  CodeFileDiff: ({ patches, omitted }: { patches: string[]; omitted?: string }) =>
    <pre data-testid="diff">{omitted ?? patches.join("|")}</pre>,
}));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

async function render(changes: CodeFileChange[]) {
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
      <TooltipProvider><CodeFileChanges changes={changes} /></TooltipProvider>
    </NextIntlClientProvider>,
  ));
}

// The diff opens in a popover, portaled out of the card.
const diffs = () => [...document.querySelectorAll("[data-testid=diff]")].map((node) => node.textContent);
const toggle = (label: string) => [...host.querySelectorAll("button")].find((node) => node.textContent?.includes(label));

describe("CodeFileChanges (MIN-1205)", () => {
  it("opens one file's diff in a popover from its own row, and offers nothing for a file git did not read", async () => {
    await render([
      { path: "lib/a.ts", change: "modified", additions: 3, deletions: 1, patches: ["patch-a"] },
      { path: "lib/b.ts", change: "modified", additions: 1, deletions: 0, patches: ["patch-b1", "patch-b2"] },
      { path: "logo.png", change: "added", omitted: "binary" },
      { path: "notes.md", change: "modified" },
    ]);
    expect(diffs()).toEqual([]);
    // The fold, then one toggle per file git read: no button shows every diff at once.
    expect([...host.querySelectorAll("button")].map((node) => node.textContent)).toHaveLength(4);
    expect(toggle("notes.md")).toBeUndefined();
    expect(host.textContent).toContain("notes.md");

    await act(async () => toggle("b.ts")!.click());
    expect(toggle("b.ts")!.getAttribute("aria-expanded")).toBe("true");
    expect(diffs()).toEqual(["patch-b1|patch-b2"]);
    // Inline, the card holds no diff: it is in the popover.
    expect(host.querySelector("[data-testid=diff]")).toBeNull();
    await act(async () => toggle("b.ts")!.click());
    expect(diffs()).toEqual([]);
  });

  it("opens a binary file's popover on what git could not show", async () => {
    // jsdom sends no pointerdown, so a second Radix popover is opened from a fresh render.
    await render([{ path: "logo.png", change: "added", omitted: "binary" }]);
    await act(async () => toggle("logo.png")!.click());
    expect(diffs()).toEqual(["binary"]);
  });

  it("says how many files in one line that folds the list, with no total of lines", async () => {
    await render([{ path: "lib/a.ts", change: "modified", additions: 3, deletions: 1, patches: ["patch-a"] }]);
    const fold = toggle("1 file edited")!;
    expect(fold.textContent).toBe("1 file edited");
    expect(fold.getAttribute("aria-expanded")).toBe("true");
    await act(async () => fold.click());
    expect(host.textContent).not.toContain("a.ts");
  });

  it("shows five files at first, and the others once asked", async () => {
    await render(Array.from({ length: 7 }, (_, index) => ({ path: `src/f${index}.ts`, change: "added" as const })));
    expect(toggle("7 files created")!.getAttribute("aria-expanded")).toBe("true");
    expect(host.textContent).toContain("f4.ts");
    expect(host.textContent).not.toContain("f5.ts");
    await act(async () => toggle("Show more")!.click());
    expect(host.textContent).toContain("f6.ts");
    expect(toggle("Show more")).toBeUndefined();
  });
});
