// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import messages from "@/messages/en.json";

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ firstTotpFactorId: vi.fn(), verifyTotp: vi.fn(), user: { email: "me@example.com", app_metadata: {} } }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/settings/settings-ui", () => ({
  SettingsGroup: ({ children, title }: { children: React.ReactNode; title: string }) => <section><h2>{title}</h2>{children}</section>,
  SettingsRow: ({ label, hint, control }: { label: string; hint?: string; control?: React.ReactNode }) => (
    <div><span>{label}</span><span>{hint}</span>{control}</div>
  ),
}));
vi.mock("@/components/admin/admin-instance-status", () => ({
  StateMark: ({ label }: { label: string }) => <span>{label}</span>,
}));
vi.mock("@/components/ui/confirm-delete-dialog", () => ({
  ConfirmDeleteDialog: () => null,
}));

import { AdminPushSection } from "./admin-push-section";

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function render(push: Record<string, unknown>) {
  const status = {
    source: "instance", ready: true, subject: "https://minddy.example.com", subjectSource: "address",
    subjectProblem: null, createdAt: "2026-12-13T10:00:00Z", canRegenerate: true, ...push,
  };
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(status), { status: 200 })));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <AdminPushSection />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );
  });
  await vi.waitFor(async () => {
    await act(async () => {});
    expect(container.textContent).toContain(messages.Admin.push.browsers);
  });
}

const regenerateButton = () =>
  [...container.querySelectorAll("button")].find((button) => button.textContent === messages.Admin.push.regenerate);

describe("AdminPushSection (MIN-856)", () => {
  it("offers to replace the instance's own keys", async () => {
    await render({});
    expect(regenerateButton()).toBeDefined();
    expect(container.textContent).toContain(messages.Admin.push.regenerateHint);
  });

  it("offers to replace keys the instance can't read, the only way back", async () => {
    await render({ source: "none", ready: false, createdAt: null });
    expect(container.textContent).toContain(messages.Admin.push.offUnreadable);
    expect(regenerateButton()).toBeDefined();
    expect(container.textContent).toContain(messages.Admin.push.replaceUnreadableHint);
  });

  it("offers nothing to replace when the environment file supplies the keys", async () => {
    await render({ source: "file", canRegenerate: false, createdAt: null });
    expect(regenerateButton()).toBeUndefined();
  });
});
