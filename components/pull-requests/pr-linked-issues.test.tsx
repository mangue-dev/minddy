// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { PullRequestListItem } from "@/lib/agent-api";

// Render the popover's content inline: the test reads what it lists.
// Stubs for the UI primitives the component under test renders.
const uiStubs = vi.hoisted(() => {
  let value: Promise<Record<string, unknown>> | undefined;
  return () => (value ??= (async () => {
  const Pass = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  return {
    Button: ({ children }: { children?: React.ReactNode }) => <button type="button">{children}</button>,
    Popover: Pass, PopoverTrigger: Pass, PopoverContent: Pass,
    Spinner: () => null,
    cn: (...names: unknown[]) => names.filter(Boolean).join(" "),
  };
})());
});
vi.mock("@/components/ui/button", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), Button: stubs.Button };
});
vi.mock("@/components/ui/popover", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), Popover: stubs.Popover, PopoverTrigger: stubs.PopoverTrigger, PopoverContent: stubs.PopoverContent };
});
vi.mock("@/components/ui/spinner", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), Spinner: stubs.Spinner };
});
vi.mock("@/components/ui/app-tooltip", () => ({ AppTooltip: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/components/issue-indicators", () => ({
  StatusIndicator: ({ status }: { status: string }) => <span data-status={status} />,
}));
vi.mock("./pr-unlink-confirmation", () => ({ usePrUnlinkConfirmation: () => ({ isPending: false, requestUnlink: vi.fn() }) }));

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenuItem: ({ children }: { children: React.ReactNode }) => <div role="menuitem">{children}</div>,
}));

const { PrLinkedIssues, PrUnlinkMenuItem } = await import("./pr-linked-issues");
const { PrCompactProvider } = await import("./pr-compact");

const issue = (id: string, number: number, status = "in_review") => (
  { id, number, title: `Issue ${number}`, project_id: "p", project_key: "MIN", status }
);
const itemWith = (...issues: ReturnType<typeof issue>[]) => (
  { prId: "pr", issue: null, project: null, issues } as unknown as PullRequestListItem
);
const render = (children: React.ReactNode, compact = false) => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(
    <NextIntlClientProvider locale="en" messages={messages}>
      <PrCompactProvider value={compact}>{children}</PrCompactProvider>
    </NextIntlClientProvider>,
  );
  return host;
};

describe("PrLinkedIssues", () => {
  it("shows each linked issue's status in the popover, like the relations popover", () => {
    const item = {
      prId: "pr", issue: null, project: null,
      issues: [
        { id: "a", number: 1, title: "Ship it", project_id: "p", project_key: "MIN", status: "in_review" },
        { id: "b", number: 2, title: "Old work", project_id: "p", project_key: "MIN", status: "done" },
      ],
    } as unknown as PullRequestListItem;
    const html = renderToStaticMarkup(
      <NextIntlClientProvider locale="en" messages={messages}>
        <PrLinkedIssues item={item} onOpenIssue={() => {}} />
      </NextIntlClientProvider>,
    );
    expect(html).toContain('data-status="in_review"');
    expect(html).toContain('data-status="done"');
    expect(html).toMatch(/line-through[^>]*>Old work/);
  });

  // A narrow header has no room for both the identifier and its button: the
  // unlink action moves to the more menu, and must not be lost (MIN-1348).
  it("moves the single issue's unlink action to the menu in a narrow header", () => {
    const item = itemWith(issue("a", 1));
    const unlink = "Unlink MIN-1 from this pull request";
    const header = <PrLinkedIssues item={item} onOpenIssue={() => {}} />;
    expect(render(header).querySelectorAll("button")).toHaveLength(2);
    const compact = render(header, true);
    expect(compact.querySelectorAll("button")).toHaveLength(1);
    expect(compact.textContent).toBe("MIN-1");
    expect(render(<PrUnlinkMenuItem item={item} />).querySelector('[role="menuitem"]')?.textContent).toBe(unlink);
  });

  it("shortens several issues to their count in a narrow header, each unlinked from the popover", () => {
    const item = itemWith(issue("a", 1), issue("b", 2));
    const header = <PrLinkedIssues item={item} onOpenIssue={() => {}} />;
    expect(render(header).querySelector("button")?.textContent).toBe("2 linked issues");
    const compact = render(header, true);
    expect(compact.querySelector("button")?.textContent).toBe("2");
    // The count, then each issue's own button and its unlink button.
    expect(compact.querySelectorAll("button")).toHaveLength(5);
    expect(render(<PrUnlinkMenuItem item={item} />).textContent).toBe("");
  });
});
