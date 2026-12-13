// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import messages from "@/messages/en.json";

vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("@/components/model-logo", () => ({ ProviderLogo: () => null }));
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ firstTotpFactorId: vi.fn(), verifyTotp: vi.fn(), user: { email: "me@example.com", app_metadata: {} } }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/settings/settings-ui", () => ({
  SettingsGroup: ({ children, title }: { children: React.ReactNode; title: string }) => <section><h2>{title}</h2>{children}</section>,
  SettingsEmpty: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}));
vi.mock("@/components/ui/confirm-delete-dialog", () => ({
  ConfirmDeleteDialog: ({ open, title }: { open: boolean; title: string }) => (open ? <div role="alertdialog">{title}</div> : null),
}));

import { AdminAiProviders } from "./admin-ai-providers";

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

async function render(providers: unknown[]) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ providers, missing: [] }), { status: 200 })));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <AdminAiProviders onChanged={() => {}} />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );
  });
  await vi.waitFor(async () => {
    await act(async () => {});
    expect(container.textContent).not.toContain("Loading");
  });
}

describe("AdminAiProviders (MIN-852)", () => {
  it("lists the instance's providers, the file key without a Remove button", async () => {
    await render([
      { provider: "openrouter", key_prefix: "sk-or-v1-…", base_url: null, validated_at: "2026-12-13T10:00:00Z", source: "file" },
      { provider: "anthropic", key_prefix: "sk-ant-…", base_url: null, validated_at: "2026-12-13T10:00:00Z", source: "app" },
    ]);
    const text = container.textContent ?? "";
    expect(text).toContain("OpenRouter");
    expect(text).toContain("Anthropic");
    expect(text).toContain(messages.Admin.aiProviders.fileSource);
    const removes = [...container.querySelectorAll("button")].filter((button) => button.textContent === messages.Account.aiKeyRemove);
    expect(removes).toHaveLength(1);
  });

  it("says what an instance without a provider runs on", async () => {
    await render([]);
    expect(container.textContent).toContain(messages.Admin.aiProviders.empty);
  });
});
