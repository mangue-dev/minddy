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

const diffs = () => [...host.querySelectorAll("[data-testid=diff]")].map((node) => node.textContent);
const toggle = (label: string) => [...host.querySelectorAll("button")].find((node) => node.textContent?.includes(label));

describe("CodeFileChanges (MIN-1205)", () => {
  it("unfolds one file's diff from its own row, and offers nothing for a file git did not read", async () => {
    await render([
      { path: "lib/a.ts", change: "modified", additions: 3, deletions: 1, patches: ["patch-a"] },
      { path: "lib/b.ts", change: "modified", additions: 1, deletions: 0, patches: ["patch-b1", "patch-b2"] },
      { path: "logo.png", change: "added", omitted: "binary" },
      { path: "notes.md", change: "modified" },
    ]);
    expect(diffs()).toEqual([]);
    // No button shows every diff at once: each file opens on its own.
    expect([...host.querySelectorAll("button")].map((node) => node.textContent)).toHaveLength(3);
    expect(toggle("notes.md")).toBeUndefined();

    await act(async () => toggle("b.ts")!.click());
    expect(toggle("b.ts")!.getAttribute("aria-expanded")).toBe("true");
    expect(diffs()).toEqual(["patch-b1|patch-b2"]);
    await act(async () => toggle("logo.png")!.click());
    expect(diffs()).toEqual(["patch-b1|patch-b2", "binary"]);
    await act(async () => toggle("b.ts")!.click());
    expect(diffs()).toEqual(["binary"]);
  });

  it("unfolds a single file's diff from the card's header", async () => {
    await render([{ path: "lib/a.ts", change: "modified", additions: 3, deletions: 1, patches: ["patch-a"] }]);
    const header = toggle("Edited a.ts")!;
    expect(header.getAttribute("aria-expanded")).toBe("false");
    await act(async () => header.click());
    expect(diffs()).toEqual(["patch-a"]);
  });

  it("keeps a single file the CLI alone reported as a plain header", async () => {
    await render([{ path: "lib/a.ts", change: "modified", additions: 3, deletions: 1 }]);
    expect(host.querySelector("button")).toBeNull();
    expect(host.textContent).toContain("Edited a.ts");
  });
});
