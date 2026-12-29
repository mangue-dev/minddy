// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BuildActions, BuildEntry } from "@/components/agent/build-actions";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { PrSecurity, PrSecurityFinding } from "@/lib/pr-security";
import messages from "@/messages/en.json";
import { PrInsights } from "./pr-insights";
import { PrSecurityRow } from "./pr-security-row";

const finding = (path: string, over: Partial<PrSecurityFinding> = {}): PrSecurityFinding =>
  ({ path, kinds: ["injection"], explanation: "The name goes into the query.", uncertain: false, dismissed: false, ...over });
const security = (over: Partial<PrSecurity> = {}): PrSecurity => ({
  enabled: true, status: "clear", headSha: "sha", findings: [], scannedFiles: 4, missedFiles: 0, canScan: false, canDismiss: true, ...over,
});
const copy = { id: "copy", destination: { kind: "copy" }, label: "Copy as prompt", icon: null } as BuildEntry;
const agent = { id: "agent", destination: { kind: "agent" }, label: "Launch an agent", icon: null } as BuildEntry;

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
const on = { send: vi.fn(), openFile: vi.fn(), scan: vi.fn(), dismiss: vi.fn() };

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.clearAllMocks();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const row = (value: PrSecurity | null, entries: BuildEntry[] = [agent, copy], loading = false) => (
  <PrSecurityRow security={value} loading={loading} build={{ entries, kindEntries: [{ kind: "security" }], primaryKind: "security", label: "Agent", run: on.send } as unknown as BuildActions} onOpenFile={on.openFile}
    onScan={on.scan} onDismissedChange={on.dismiss} pending={false} />
);
const render = (content: React.ReactNode) => act(async () => root.render(
  <NextIntlClientProvider locale="en" messages={messages}><TooltipProvider>{content}</TooltipProvider></NextIntlClientProvider>,
));
const pill = () => host.querySelector<HTMLButtonElement>('[data-testid="pr-status-card-security"]')!;
const panel = () => document.querySelector<HTMLElement>('[data-testid="pr-security-popover"]')!;
const open = async (value: PrSecurity | null, entries?: BuildEntry[]) => {
  await render(row(value, entries));
  await act(async () => pill().click());
};
const press = (name: string) => act(async () =>
  [...panel().querySelectorAll("button")].find((button) => (button.getAttribute("aria-label") ?? button.textContent) === name)!.click());

const menuItems = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
/** The Agent button opens its menu on the key: jsdom has no pointer events. */
const openMenu = () => act(async () => {
  [...panel().querySelectorAll("button")].find((button) => button.textContent === "Agent")!
    .dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
});

describe("the security row", () => {
  it.each([
    ["running", {}, "Scan in progress"], ["clear", {}, "Nothing flagged"],
    ["clear", { missedFiles: 2 }, "Nothing flagged, partial scan"],
    ["clear", { findings: [finding("a.ts", { dismissed: true })] }, "Findings dismissed"],
    ["flagged", { findings: [finding("a.ts"), finding("b.ts"), finding("c.ts", { dismissed: true })] }, "2 files to check"],
    ["draft", {}, "Not scanned"], ["no_code", {}, "No code to scan"], ["not_scanned", {}, "Not scanned"],
    ["hidden", {}, "Not scanned"], ["no_ai", {}, "Not scanned"], ["limited", {}, "Not scanned"], ["failed", {}, "Scan failed"],
  ] as const)("says a scan is %s %o", async (status, over, label) => {
    await render(row(security({ status, ...over } as Partial<PrSecurity>)));
    expect(pill().textContent).toBe(label);
    // Green stays with the checks that prove something.
    expect(pill().className).not.toContain("success");
  });

  it("lists what to check, opens a file, and sends the prompt or dismisses a finding", async () => {
    await open(security({ status: "flagged", missedFiles: 1, findings: [finding("app/users.ts", { kinds: ["injection", "origin"], uncertain: true })] }));
    expect([...panel().querySelectorAll('[data-slot="badge"]')].map((kind) => kind.textContent))
      .toEqual(["Injection", "Origin of a request not checked"]);
    expect(panel().textContent).toContain("The name goes into the query.");
    expect(panel().textContent).toContain("A second read did not find the problem.");
    expect(panel().textContent).toContain("1 file could not be scanned");
    expect(panel().textContent).toContain("It can flag sound code and miss real problems.");

    await press("Dismiss");
    expect(on.dismiss).toHaveBeenCalledExactlyOnceWith("app/users.ts", true);
    await openMenu();
    expect(menuItems().map((item) => item.textContent)).toEqual(["Launch an agent", "Copy as prompt"]);
    await act(async () => menuItems()[1].click());
    expect(on.send.mock.calls[0][0]).toEqual(copy.destination);
    expect(panel()).toBeNull();
    await act(async () => pill().click());
    await press("app/users.ts");
    expect(on.openFile).toHaveBeenCalledExactlyOnceWith("app/users.ts");
  });

  it("keeps the copy where no agent can run, and offers nothing to send once every finding is dismissed", async () => {
    await open(security({ status: "flagged", findings: [finding("a.ts")] }), [copy]);
    await openMenu();
    expect(menuItems().map((item) => item.textContent)).toEqual(["Copy as prompt"]);
    await act(async () => menuItems()[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    await render(row(security({ findings: [finding("a.ts", { dismissed: true })] })));
    expect(panel().textContent).not.toContain("Agent");
    await press("Put back to check");
    expect(on.dismiss).toHaveBeenCalledExactlyOnceWith("a.ts", false);
  });

  it("starts a scan only for who may", async () => {
    await open(security({ status: "not_scanned", canScan: true }));
    await press("Scan now");
    expect(on.scan).toHaveBeenCalledOnce();
    await render(row(security({ status: "not_scanned" })));
    expect(panel().textContent).not.toContain("Scan now");
  });

  const insights = (securityRow: React.ReactNode) => (
    <PrInsights security={securityRow} readiness={null} checks={null} provider="github" deployment={null}
      conversationThreads={[]} timeline={[]} requestedReviewers={[]} canRequestReviewer={false} onRequestReviewer={() => {}}
      canAct={() => false} acting={null} onAction={() => {}} onOpenConversations={() => {}} onOpenReviewApprove={() => {}}
      onStartFileReview={() => {}} numoMerge={null} checksOpen={false} onChecksOpenChange={() => {}} />
  );
  const rows = () => [...host.querySelectorAll("[data-testid^=pr-status-card-]")].map((element) => element.getAttribute("data-testid"));

  it("comes before the checks", async () => {
    await render(insights(row(security())));
    expect(rows().slice(0, 2)).toEqual(["pr-status-card-security", "pr-status-card-checks"]);
  });

  it("is the only row that waits for the scan to be read", async () => {
    await render(insights(row(null, undefined, true)));
    expect(host.querySelector('[data-testid="pr-security-skeleton"]')).not.toBeNull();
    expect(rows()[0]).toBe("pr-status-card-checks");
  });
});
