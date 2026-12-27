// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ADMIN_SECTIONS, adminSectionAnchor } from "@/lib/admin-sections";

const auth = vi.hoisted(() => ({
  firstTotpFactorId: vi.fn(),
  verifyTotp: vi.fn(),
  user: { email: "me@example.com", app_metadata: {} } as { email: string; app_metadata: Record<string, unknown> },
}));
const local = vi.hoisted(() => ({ secondFactorWaived: false }));
vi.mock("@/lib/use-mfa-status", () => ({ useSecondFactorWaived: () => local.secondFactorWaived }));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => auth }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/settings/settings-ui", () => ({
  SettingsGroup: ({ children, title, action, id }: { children: React.ReactNode; title: string; action?: React.ReactNode; id?: string }) => (
    <section id={id}><h2>{title}</h2>{action}{children}</section>
  ),
  SettingsRow: ({ label, hint, control, children }: { label: React.ReactNode; hint: React.ReactNode; control: React.ReactNode; children: React.ReactNode }) => (
    <div data-row>{label}<p>{hint}</p>{control}{children}</div>
  ),
}));
vi.mock("@/components/ui/dialog", () => {
  const Pass = ({ children }: { children: React.ReactNode }) => <div>{children}</div>;
  return {
    Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) => (open ? <div role="dialog">{children}</div> : null),
    DialogContent: Pass, DialogHeader: Pass, DialogFooter: Pass, DialogTitle: Pass, DialogDescription: Pass,
  };
});
vi.mock("@/components/ui/app-tooltip", () => ({
  AppTooltip: ({ children, label }: { children: React.ReactNode; label: React.ReactNode }) => <>{children}<span data-tooltip>{label}</span></>,
  SelfLabelTooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
// The six-slot code field, reduced to what the dialog relies on: its value
// and the submit on the sixth digit.
vi.mock("@/components/otp-input", () => ({
  OtpInput: ({ value, onChange, onComplete, "aria-label": label }: { value: string; onChange: (v: string) => void; onComplete?: (v: string) => void; "aria-label"?: string }) => (
    <input data-otp aria-label={label} value={value} onChange={(event) => {
      onChange(event.target.value);
      if (event.target.value.length === 6) onComplete?.(event.target.value);
    }} />
  ),
}));
vi.mock("@/components/ui/confirm-delete-dialog", () => ({
  ConfirmDeleteDialog: ({ open, title }: { open: boolean; title: string }) => (open ? <div role="alertdialog">{title}</div> : null),
}));

import { AdminInstanceDashboard } from "./admin-instance-dashboard";
import { AdminVariablesDashboard } from "./admin-variables-dashboard";

// The Instance and Variables tabs (MIN-1185) read the same queries: each test
// renders both, as an administrator moving between them would see them.
const AdminTabs = () => <TooltipProvider><AdminInstanceDashboard /><AdminVariablesDashboard /></TooltipProvider>;

const variables = [
  {
    key: "GITHUB_APP_CLIENT_SECRET", theme: "forges", kind: "secret", applies: "live", sensitive: true,
    source: "both", value: "••••6789", fileValue: "••••", history: [],
  },
  {
    key: "ADMIN_EMAILS", theme: "administrators", kind: "emailList", applies: "live", sensitive: true,
    source: "both", value: "me@example.com,ops@example.com", fileValue: "ops@example.com", history: [
      { index: 0, action: "set", actorName: "Me", at: "2026-10-29T10:00:00Z", value: "me@example.com,ops@example.com" },
      { index: 1, action: "set", actorName: "Ops", at: "2026-10-28T10:00:00Z", value: "ops@example.com" },
      { index: 2, action: "set", actorName: "Ops", at: "2026-10-27T10:00:00Z", value: "ops@example.com,me@example.com" },
    ],
  },
  {
    key: "MINDDY_PUBLIC_SITE_NAME", theme: "site", kind: "text", applies: "restart",
    source: "file", value: "Acme tickets", fileValue: "Acme tickets", history: [],
  },
  {
    key: "INVITATION_EMAIL_FROM", theme: "email", kind: "text", applies: "live",
    source: "unset", value: null, fileValue: null, history: [],
  },
];
// What the agent reported: one service down, a backup, no operation running.
let instanceStatus: Record<string, unknown>;
const agentStatus = () => ({
  transport: "agent", generatedAt: new Date().toISOString(), release: "0.51.0", latestRelease: "0.52.1", nextRelease: "0.52.0", update: null, mode: "full",
  services: [{ name: "minddy", state: "running", health: "healthy" }, { name: "storage", state: "exited", health: "" }],
  disk: { path: "/var/lib/minddy", availableBytes: 40e9, totalBytes: 80e9 },
  backup: { ok: true, finishedAt: new Date().toISOString(), archive: "a.tar.age", bytes: 1e8, scope: "full", error: null, warnings: [] },
  verify: null, jobs: [], schedulerReportedAt: null, doctor: null, operations: [], canOperate: true,
  alerts: { enabled: true, email: true },
});
const job = (path: string, fields: Record<string, unknown> = {}) => ({
  path, schedule: "0 * * * *", lastRunAt: null, status: null, ok: null, durationMs: null, error: null,
  nextRunAt: null, lastFailureAt: null, lastFailure: null, ...fields,
});
const capabilities = {
  transactionalEmail: {
    id: "transactionalEmail", requirement: "optional", state: "incomplete", configured: false,
    missing: ["INVITATION_EMAIL_FROM", "RESEND_API_KEY"], diagnostic: "Resend selected but configuration is missing.",
  },
  supabase: { id: "supabase", requirement: "required", state: "ready", configured: true, missing: [], diagnostic: "ok" },
};
// The history of its measures, asked for by range; none by default.
let instanceMeasures: Record<string, unknown> | null;
// How the instance reaches GitHub and GitLab (MIN-854): relay on, not registered yet.
let gitStatus: Record<string, unknown>;
const relayPending = () => ({
  mode: "relay", ownApp: { github: false, gitlab: false }, optedOut: false,
  relay: { pinned: false, state: "pending", instanceId: null, failure: null, missing: [] },
  reachability: "public",
});
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
const fetchMock = vi.fn<typeof fetch>();
let host: HTMLDivElement;
let root: Root;
// react-query notifies subscribers on a macrotask, so settle one before asserting.
const flush = async (fn?: () => void) => { await act(async () => { fn?.(); await new Promise((resolve) => setTimeout(resolve, 0)); }); };
const button = (text: string, scope: ParentNode = document) =>
  Array.from(scope.querySelectorAll("button")).find((b) => b.textContent?.trim() === text)!;
const type = async (input: HTMLInputElement, value: string) => flush(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
});

const renderDashboard = () => root.render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><NextIntlClientProvider locale="en" messages={messages} timeZone="UTC"><AdminTabs /></NextIntlClientProvider></QueryClientProvider>);

beforeEach(async () => {
  local.secondFactorWaived = false;
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", fetchMock);
  instanceStatus = agentStatus();
  instanceMeasures = null;
  gitStatus = relayPending();
  fetchMock.mockReset().mockImplementation(async (url, init) => {
    if (String(url) === "/api/admin/git") return json(gitStatus);
    if (String(url) === "/api/admin/capabilities") return json({ capabilities, instanceOverrides: "enabled" });
    if (String(url) === "/api/admin/instance/status") return json(instanceStatus);
    if (String(url).startsWith("/api/admin/instance/measures")) return json({ measures: instanceMeasures });
    if (String(url) === "/api/admin/instance/alerts") return json({ ...JSON.parse(String(init!.body)), email: true });
    if (String(url) === "/api/admin/instance/operations") return json({ id: "op", requestedAt: "2026-12-12T10:00:00Z" }, 202);
    return !init?.method || init.method === "GET" ? json({ status: "enabled", variables }) : json({ key: "x" });
  });
  auth.firstTotpFactorId.mockReset().mockResolvedValue("factor-1");
  auth.verifyTotp.mockReset().mockResolvedValue(undefined);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await flush(renderDashboard);
  // The capabilities load first; the variables query waits for them.
  await flush();
  await flush();
});
afterEach(async () => {
  await flush(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("Variables tab (MIN-847, MIN-1185)", () => {
  it("groups the variables by theme, says where each value comes from and hides secrets", () => {
    expect(Array.from(host.querySelectorAll("h2")).map((h) => h.textContent)).toContain("GitHub and GitLab");
    expect(host.textContent).toContain("GitHub App client secret");
    expect(host.textContent).toContain("Set here, overriding the file");
    expect(host.textContent).toContain("••••6789");
    expect(host.textContent).toContain("From the file");
    expect(host.textContent).not.toMatch(/gh-secret/);
  });

  it("mentions no second factor on the desktop app's local instance (MIN-1164)", async () => {
    const adminRow = () => Array.from(host.querySelectorAll("[data-row]")).find((r) => r.textContent?.includes("ADMIN_EMAILS"))!;
    const secretRow = () => Array.from(host.querySelectorAll("[data-row]")).find((r) => r.textContent?.includes("GITHUB_APP_CLIENT_SECRET"))!;
    expect(adminRow().textContent).toContain("two-factor authentication");
    await flush(() => button("Edit", secretRow()).click());
    expect(document.querySelector('[role="dialog"]')!.textContent).toContain("asks for your two-factor code");
    await flush(() => button("Cancel", document.querySelector('[role="dialog"]')!).click());

    local.secondFactorWaived = true;
    await flush(() => root.unmount());
    root = createRoot(host);
    await flush(renderDashboard);
    await flush();
    await flush();
    expect(adminRow().textContent).toContain("Confirmed addresses that may open this dashboard");
    expect(adminRow().textContent).not.toContain("two-factor");
    await flush(() => button("Edit", secretRow()).click());
    expect(document.querySelector('[role="dialog"]')!.textContent).not.toContain("two-factor");
  });

  it("never pre-fills a secret and saves what is typed", async () => {
    const row = Array.from(host.querySelectorAll("[data-row]")).find((r) => r.textContent?.includes("GITHUB_APP_CLIENT_SECRET"))!;
    await flush(() => button("Edit", row).click());
    const input = document.querySelector('[role="dialog"] input') as HTMLInputElement;
    expect(input.value).toBe("");
    expect(input.type).toBe("password");
    await type(input, "gh-secret-new");
    await flush(() => button("Save", document.querySelector('[role="dialog"]')!).click());
    const write = fetchMock.mock.calls.find(([, init]) => init?.method === "PATCH")!;
    expect(JSON.parse(String(write[1]!.body))).toEqual({ key: "GITHUB_APP_CLIENT_SECRET", value: "gh-secret-new" });
  });

  it("asks for a fresh second factor, then replays the same save", async () => {
    let attempts = 0;
    fetchMock.mockImplementation(async (_url, init) => {
      if (init?.method === "PATCH") {
        attempts += 1;
        return attempts === 1 ? json({ code: "reauth_required", error: "too old" }, 403) : json({ key: "GITHUB_APP_CLIENT_SECRET" });
      }
      return json({ status: "enabled", variables });
    });
    const row = Array.from(host.querySelectorAll("[data-row]")).find((r) => r.textContent?.includes("GITHUB_APP_CLIENT_SECRET"))!;
    await flush(() => button("Edit", row).click());
    await type(document.querySelector('[role="dialog"] input') as HTMLInputElement, "gh-secret-new");
    await flush(() => button("Save", document.querySelector('[role="dialog"]')!).click());
    expect(document.body.textContent).toContain("Confirm it’s you");
    const dialogs = document.querySelectorAll('[role="dialog"]');
    const codeInput = dialogs[dialogs.length - 1].querySelector("input[data-otp]") as HTMLInputElement;
    // The sixth digit submits on its own, without the Confirm button.
    await type(codeInput, "123456");
    await flush();
    expect(auth.verifyTotp).toHaveBeenCalledTimes(1);
    expect(auth.verifyTotp).toHaveBeenCalledWith("factor-1", "123456");
    expect(attempts).toBe(2);
    // Both dialogs close once the replayed save succeeds.
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(0);
  });

  it("finds a variable by its name, label or help, ignoring case and accents", async () => {
    const search = host.querySelector('input[type="search"]') as HTMLInputElement;
    await type(search, "github_app_client");
    expect(host.textContent).toContain("GITHUB_APP_CLIENT_SECRET");
    expect(host.textContent).not.toContain("MINDDY_PUBLIC_SITE_NAME");
    await type(search, "INSTÀNCE NAME");
    expect(host.textContent).toContain("MINDDY_PUBLIC_SITE_NAME");
    expect(host.textContent).not.toContain("GITHUB_APP_CLIENT_SECRET");
    await type(search, "nothing like this");
    expect(host.textContent).toContain("No variable matches “nothing like this”.");
    await flush(() => host.querySelector<HTMLButtonElement>('button[aria-label="Clear search"]')!.click());
    expect(host.textContent).toContain("GITHUB_APP_CLIENT_SECRET");
    expect(host.textContent).toContain("MINDDY_PUBLIC_SITE_NAME");
  });

  it("explains each source badge in a tooltip", () => {
    const tooltips = Array.from(host.querySelectorAll("[data-tooltip]")).map((tip) => tip.textContent);
    expect(tooltips).toContain(messages.Admin.instance.sourceHelp.file);
    expect(tooltips).toContain(messages.Admin.instance.sourceHelp.both);
  });

  it("asks for confirmation before removing an override", async () => {
    const row = Array.from(host.querySelectorAll("[data-row]")).find((r) => r.textContent?.includes("GITHUB_APP_CLIENT_SECRET"))!;
    await flush(() => button("Remove", row).click());
    expect(document.querySelector('[role="alertdialog"]')?.textContent).toBe("Remove the value of GitHub App client secret?");
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "DELETE")).toBe(false);
  });

  it("refuses to save an administrator list without your own address", async () => {
    const row = Array.from(host.querySelectorAll("[data-row]")).find((r) => r.textContent?.includes("ADMIN_EMAILS"))!;
    await flush(() => button("Edit", row).click());
    const input = document.querySelector('[role="dialog"] input') as HTMLInputElement;
    expect(input.value).toBe("me@example.com,ops@example.com");
    // One letter off one's own address is enough to lock oneself out.
    await type(input, "m@example.com,ops@example.com");
    expect(document.querySelector('[role="alert"]')?.textContent).toContain("me@example.com");
    expect(button("Save", document.querySelector('[role="dialog"]')!).disabled).toBe(true);
    await flush(() => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PATCH")).toBe(false);
    await type(input, "ops@example.com, ME@example.com");
    expect(document.querySelector('[role="alert"]')).toBeNull();
    expect(button("Save", document.querySelector('[role="dialog"]')!).disabled).toBe(false);
  });

  it("will not remove an override when the file list does not name you", () => {
    const row = Array.from(host.querySelectorAll("[data-row]")).find((r) => r.textContent?.includes("ADMIN_EMAILS"))!;
    expect(button("Remove", row).disabled).toBe(true);
    const other = Array.from(host.querySelectorAll("[data-row]")).find((r) => r.textContent?.includes("GITHUB_APP_CLIENT_SECRET"))!;
    expect(button("Remove", other).disabled).toBe(false);
  });

  it("an administrator by role may leave the list", async () => {
    auth.user = { email: "me@example.com", app_metadata: { role: "admin" } };
    await flush(() => root.render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><NextIntlClientProvider locale="en" messages={messages} timeZone="UTC"><AdminTabs key="role" /></NextIntlClientProvider></QueryClientProvider>));
    await flush();
    await flush();
    const row = Array.from(host.querySelectorAll("[data-row]")).find((r) => r.textContent?.includes("ADMIN_EMAILS"))!;
    expect(button("Remove", row).disabled).toBe(false);
    auth.user = { email: "me@example.com", app_metadata: {} };
  });

  it("will not restore an administrator list that does not name you", async () => {
    const row = Array.from(host.querySelectorAll("[data-row]")).find((r) => r.textContent?.includes("ADMIN_EMAILS"))!;
    await flush(() => Array.from(row.querySelectorAll("button")).find((b) => b.textContent?.startsWith("History"))!.click());
    const restores = Array.from(row.querySelectorAll("button")).filter((b) => b.textContent?.trim() === "Restore");
    expect(restores.map((b) => b.disabled)).toEqual([true, false]);
    expect(row.textContent).toContain(messages.Admin.instance.keepOwnAddressRestore);
  });
});

describe("Instance health (MIN-1146, MIN-1185)", () => {
  it("shows the services that need attention, and an incomplete feature with what it misses and where to set it up", () => {
    expect(host.textContent).toContain("1 service needs attention");
    expect(host.textContent).toContain("storage");
    const row = Array.from(host.querySelectorAll("[data-row]")).find((r) => r.textContent?.startsWith("Notification emails"))!;
    expect(row.textContent).toContain("Missing: INVITATION_EMAIL_FROM, RESEND_API_KEY");
    expect(row.querySelector("a")!.getAttribute("href")).toBe("/admin?tab=variables#instance-theme-email");
    expect(host.textContent).toContain("WorkingDatabase and sign-in");
  });

  it("puts the state of each feature in its group of variables, and links a missing variable to its row", () => {
    const email = host.querySelector("#instance-theme-email")!;
    expect(email.textContent).toContain("Notification emails: Incomplete");
    expect(email.textContent).toContain("To finish setting up Notification emails, set:");
    const link = Array.from(email.querySelectorAll("a")).find((a) => a.textContent === "INVITATION_EMAIL_FROM")!;
    expect(link.getAttribute("href")).toBe("#instance-variable-INVITATION_EMAIL_FROM");
    // A variable the tab cannot edit is named, not linked.
    expect(Array.from(email.querySelectorAll("a")).some((a) => a.textContent === "RESEND_API_KEY")).toBe(false);
    expect(email.textContent).toContain("RESEND_API_KEY");
  });

  it("still shows each feature's state when the variables cannot be edited here", async () => {
    fetchMock.mockImplementation(async (url) => {
      if (String(url) === "/api/admin/git") return json(gitStatus);
      if (String(url) === "/api/admin/capabilities") return json({ capabilities, instanceOverrides: "disabled" });
      if (String(url) === "/api/admin/instance/status") return json(instanceStatus);
      return json({ status: "disabled" });
    });
    await flush(() => root.unmount());
    root = createRoot(host);
    await flush(renderDashboard);
    await flush();
    await flush();
    expect(host.textContent).toContain(messages.Admin.health.variablesOff);
    const email = host.querySelector("#instance-theme-email")!;
    expect(email.textContent).toContain("To finish setting up Notification emails, set:");
    expect(email.textContent).toContain("INVITATION_EMAIL_FROM");
    // Nothing to edit, so no variable is linked.
    expect(email.querySelector("a")).toBeNull();
    expect(host.querySelector('input[type="search"]')).toBeNull();
  });

  it("turns the alerts off for every administrator, and says what needs the agent (MIN-1294)", async () => {
    const row = () => Array.from(host.querySelectorAll("[data-row]")).find((r) => r.textContent?.startsWith("Alert administrators"))!;
    const toggle = () => row().querySelector('[role="switch"]')!;
    expect(row().textContent).toContain("By notification and email, when the disk");
    expect(toggle().getAttribute("aria-checked")).toBe("true");
    await flush(() => (toggle() as HTMLButtonElement).click());
    await flush();
    const call = fetchMock.mock.calls.find(([url]) => url === "/api/admin/instance/alerts")!;
    expect(call[1]).toMatchObject({ method: "PUT", body: JSON.stringify({ enabled: false }) });
    expect(toggle().getAttribute("aria-checked")).toBe("false");

    instanceStatus = { ...agentStatus(), transport: "none", generatedAt: null, services: [], alerts: { enabled: true, email: false } };
    await flush(() => root.unmount());
    root = createRoot(host);
    await flush(renderDashboard);
    await flush();
    expect(row().textContent).toContain("By notification, when the scheduled jobs stop. The other alerts need the host agent.");
  });

  it("asks the agent for a backup", async () => {
    await flush(() => button("Back up now").click());
    await flush();
    const call = fetchMock.mock.calls.find(([url]) => url === "/api/admin/instance/operations")!;
    expect(JSON.parse(String(call[1]?.body))).toEqual({ operation: "backup" });
  });

  async function renderWith(status: Record<string, unknown>) {
    instanceStatus = status;
    await flush(() => root.unmount());
    root = createRoot(host);
    await flush(() => root.render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><NextIntlClientProvider locale="en" messages={messages} timeZone="UTC"><AdminTabs /></NextIntlClientProvider></QueryClientProvider>));
    await flush();
    await flush();
  }

  it("lists each scheduled job with its next run and the failure it keeps (MIN-865)", async () => {
    const recent = new Date(Date.now() - 30_000).toISOString();
    const soon = new Date(Date.now() + 5 * 60_000).toISOString();
    const earlier = new Date(Date.now() - 2 * 3_600_000).toISOString();
    await renderWith({
      ...agentStatus(),
      schedulerReportedAt: recent,
      jobs: [
        job("/api/cron/fx-rate", { lastRunAt: recent, status: 500, ok: false, error: "HTTP 500", nextRunAt: soon }),
        job("/api/cron/issue-index", { lastRunAt: recent, status: 200, ok: true, nextRunAt: soon, lastFailureAt: earlier, lastFailure: "no answer" }),
      ],
    });
    expect(host.textContent).toContain("1 failed");
    await flush(() => button("Show the 2 jobs").click());
    expect(host.textContent).toContain("Error 500");
    expect(host.textContent).toContain("HTTP 500");
    expect(host.textContent).toContain("Next in 5 minutes");
    expect(host.textContent).toContain("Last failed 2 hours ago");
    expect(host.textContent).not.toContain("No scheduler is running");
  });

  it("says no scheduler runs when nothing reported for a while", async () => {
    const old = new Date(Date.now() - 3 * 3_600_000).toISOString();
    await renderWith({ ...agentStatus(), schedulerReportedAt: old, jobs: [job("/api/cron/fx-rate", { lastRunAt: old, status: 200, ok: true })] });
    expect(host.textContent).toContain("No scheduler is running");
    expect(host.textContent).toContain("The last run was 3 hours ago.");
    expect(host.textContent).toContain("sudo minddyctl logs scheduler");
  });

  it("offers the next release with its notes, and updates after a confirmation (MIN-853)", async () => {
    expect(host.textContent).toContain("Update available");
    expect(host.textContent).toContain("Releases install one at a time. The newest is 0.52.1.");
    const notes = Array.from(host.querySelectorAll("a")).find((a) => a.textContent === "Release notes")!;
    expect(notes.getAttribute("href")).toBe("https://github.com/mangue-dev/minddy/releases/tag/v0.52.0");
    await flush(() => button("Update", host).click());
    const dialog = document.querySelector('[role="alertdialog"]')!;
    expect(dialog.textContent).toContain("Update to 0.52.0?");
    expect(dialog.textContent).toContain("If 0.52.0 doesn’t start, 0.51.0 comes back on its own.");
    expect(fetchMock.mock.calls.some(([url]) => url === "/api/admin/instance/operations")).toBe(false);
    await flush(() => button("Update", dialog).click());
    await flush();
    const call = fetchMock.mock.calls.find(([url]) => url === "/api/admin/instance/operations")!;
    expect(JSON.parse(String(call[1]?.body))).toEqual({ operation: "update" });
  });

  it("says the instance is up to date when there is no next release", async () => {
    await renderWith({ ...agentStatus(), release: "0.52.1", nextRelease: null });
    expect(host.textContent).toContain("Up to date");
    expect(host.textContent).not.toContain("Update available");
    expect(button("Update", host)).toBeUndefined();
  });

  it("shows the step of an update under way instead of the button", async () => {
    const update = { from: "0.51.0", to: "0.52.0", state: "running", step: "migrate", startedAt: new Date().toISOString(), finishedAt: null, error: null, archive: null };
    await renderWith({ ...agentStatus(), update });
    expect(host.textContent).toContain("Updating to 0.52.0");
    expect(host.textContent).toContain("Updating the database.");
    expect(button("Update", host)).toBeUndefined();
  });

  it("says when an update went back to the previous release, with minddyctl's reason", async () => {
    const update = {
      from: "0.51.0", to: "0.52.0", state: "rolled-back", step: null, startedAt: new Date().toISOString(), finishedAt: new Date().toISOString(),
      error: "the application answers as 0.51.0 instead of minddy 0.52.0.", archive: null,
    };
    await renderWith({ ...agentStatus(), update });
    expect(host.textContent).toContain("Update to 0.52.0 failed");
    expect(host.textContent).toContain("0.51.0 runs again, with the same data.");
    expect(host.textContent).toContain("the application answers as 0.51.0 instead of minddy 0.52.0.");
  });

  it("reports the Cloud's backups without an action or a command", async () => {
    const warning = "The last full backup is 30 hours old.";
    const cloud = { ...agentStatus(), transport: "cloud", canOperate: false };
    await renderWith({ ...cloud, backup: { ...cloud.backup, warnings: [warning] } });
    const backups = host.querySelector(`#${adminSectionAnchor(ADMIN_SECTIONS.instanceBackups)}`)!;
    expect(backups.textContent).toContain(warning);
    expect(button("Back up now")).toBeUndefined();
    expect(host.textContent).not.toContain("minddyctl");
    await renderWith({ ...cloud, backup: null });
    expect(host.textContent).not.toContain("Last backup");
  });

  it("shows the memory, the processor and the Cloud's scheduled jobs", async () => {
    await renderWith({
      ...agentStatus(), transport: "cloud", canOperate: false,
      memory: { availableBytes: 1e9, totalBytes: 12e9 }, cpu: { usedPercent: 25, cores: 6 },
      jobs: [job("/api/cron/routines", { lastRunAt: new Date().toISOString(), status: 200, ok: true })],
      schedulerReportedAt: new Date().toISOString(),
    });
    const health = host.querySelector(`#${adminSectionAnchor(ADMIN_SECTIONS.instanceHealth)}`)!;
    expect(health.textContent).toContain("1 GB available of 12 GB");
    expect(health.textContent).toContain("Less than 10% of the memory is available.");
    expect(health.textContent).toContain("25% used, 6 cores");
    expect(host.querySelector(`#${adminSectionAnchor(ADMIN_SECTIONS.instanceJobs)}`)!.textContent).toContain("All succeeded");
    expect(host.textContent).not.toContain("Maintenance");
  });

  it("draws the history of the measures and asks for the chosen range", async () => {
    const section = () => host.querySelector(`#${adminSectionAnchor(ADMIN_SECTIONS.instanceMeasures)}`);
    await renderWith(agentStatus());
    expect(section()).toBeNull();
    instanceMeasures = { readings: 1, highest: { cpu: null, memory: 0.3, disk: 0.2 }, points: [] };
    await renderWith(agentStatus());
    expect(section()!.textContent).toContain("about ten minutes after");
    // The processor broke off after its first point; the disk was never read.
    instanceMeasures = {
      readings: 3, highest: { cpu: 0.62, memory: 0.3, disk: null },
      points: [0, 1, 2].map((index) => ({ at: `2026-12-24T1${index}:00:00.000Z`, cpu: index === 1 ? null : 0.5, memory: 0.25, disk: null })),
    };
    await renderWith(agentStatus());
    expect(section()!.textContent).toContain("Highest: 62%");
    const paths = [...section()!.querySelectorAll("figure path")].map((path) => path.getAttribute("d"));
    expect(paths).toEqual(["M16.67 50.00L16.67 50.00M83.33 50.00L83.33 50.00", "M16.67 75.00L16.67 75.00L50.00 75.00L83.33 75.00"]);
    Element.prototype.scrollIntoView = vi.fn();
    const press = (target: Element, key: string) => flush(() => void target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })));
    await press(section()!.querySelector("[role=combobox]")!, "Enter");
    await press([...document.querySelectorAll("[role=option]")].find((option) => option.textContent === "7 days")!, "Enter");
    await flush();
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toContain("/api/admin/instance/measures?range=week");
  });

  it("says when the database's changes are late to leave the server", async () => {
    const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
    const backups = () => host.querySelector(`#${adminSectionAnchor(ADMIN_SECTIONS.instanceBackups)}`)!.textContent;
    await renderWith(agentStatus());
    expect(backups()).not.toContain("Changes since the backup");
    await renderWith({ ...agentStatus(), archive: { lastSentAt: minutesAgo(3), pendingSince: minutesAgo(1) } });
    expect(backups()).toContain("Last sent 3");
    await renderWith({ ...agentStatus(), archive: { lastSentAt: minutesAgo(40), pendingSince: minutesAgo(25) } });
    expect(backups()).toContain("Late");
    expect(backups()).toContain("Oldest change waiting to be sent: 25");
  });

  it("shows the commands to run on the server without an agent", async () => {
    instanceStatus = { ...agentStatus(), transport: "none", generatedAt: null, services: [], disk: null, backup: null, canOperate: false };
    await flush(() => root.unmount());
    root = createRoot(host);
    await flush(() => root.render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><NextIntlClientProvider locale="en" messages={messages} timeZone="UTC"><AdminTabs /></NextIntlClientProvider></QueryClientProvider>));
    await flush();
    await flush();
    expect(host.textContent).toContain("sudo minddyctl agent install");
    expect(host.textContent).toContain("sudo minddyctl backup");
    expect(host.textContent).toContain("sudo minddyctl restart");
    expect(host.textContent).toContain("sudo minddyctl update");
    expect(button("Back up now")).toBeUndefined();
  });
});

describe("Git (MIN-854)", () => {
  const rerender = async () => {
    await flush(() => root.unmount());
    root = createRoot(host);
    await flush(() => root.render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><NextIntlClientProvider locale="en" messages={messages} timeZone="UTC"><AdminTabs /></NextIntlClientProvider></QueryClientProvider>));
    await flush();
    await flush();
  };

  it("says what goes through the relay and registers on request, then shows why it failed", async () => {
    expect(host.textContent).toContain("Goes through minddy: this instance's ID and host name");
    expect(host.textContent).toContain("Stays on this instance: tickets, pages");
    expect(host.textContent).toContain("Not registered yet.");
    gitStatus = { ...relayPending(), relay: { ...relayPending().relay, state: "failed", failure: { reason: "refused", status: 503, at: 1 } } };
    await flush(() => button("Register now", host).click());
    await flush();
    const call = fetchMock.mock.calls.find(([url, init]) => url === "/api/admin/git" && init?.method === "POST")!;
    expect(JSON.parse(String(call[1]!.body))).toEqual({ action: "register" });
    expect(host.textContent).toContain("minddy's relay isn't accepting instances right now.");
    expect(button("Try again", host)).toBeDefined();
  });

  it("asks before turning the relay off", async () => {
    await flush(() => (host.querySelector("#admin-git-relay") as HTMLButtonElement).click());
    expect(document.querySelector("[role=alertdialog]")?.textContent).toBe("Turn off minddy's relay?");
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PATCH")).toBe(false);
  });

  it("warns that an instance out of reach of the internet gets no live events", async () => {
    gitStatus = { ...relayPending(), reachability: "local" };
    await rerender();
    expect(host.textContent).toContain("GitHub and GitLab can't send it events.");
  });

  it("names your own app per forge and leaves the relay for the other", async () => {
    gitStatus = { ...relayPending(), mode: "own", ownApp: { github: true, gitlab: false } };
    await rerender();
    const rows = Array.from(host.querySelectorAll("[data-row]")).map((row) => row.textContent ?? "");
    expect(rows.find((row) => row.startsWith("GitHub"))).toContain("Your own app");
    expect(rows.find((row) => row.startsWith("GitLab"))).toContain("minddy's relay");
  });
});
