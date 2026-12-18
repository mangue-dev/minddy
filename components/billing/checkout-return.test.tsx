// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";

/**
 * The return from Stripe Checkout (MIN-1039): a paid subscription opens the
 * welcome dialog, a cancelled one only leaves a toast, and both clean the URL.
 */

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  invalidateQueries: vi.fn(),
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
  search: new URLSearchParams(),
}));

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: (namespace: keyof typeof en) => (key: string) =>
    (en[namespace] as Record<string, string>)[key] ?? key,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
  useSearchParams: () => mocks.search,
}));
vi.mock("sonner", () => ({ toast: mocks.toast }));
vi.mock("@tanstack/react-query", () => ({ useQueries: () => [], useQueryClient: () => ({ invalidateQueries: mocks.invalidateQueries }) }));
// The other computers' usage reads the account's machines (MIN-1212).
vi.mock("@/lib/code-agent/use-code-machines", () => ({ useCodeMachines: () => ({ all: [] }) }));
vi.mock("@/lib/use-billing-query", () => ({
  billingStatusQueryKey: ["billing", "status"],
  billingUsageQueryKey: ["billing", "usage"],
  billingAnalyticsQueryKey: ["billing", "analytics"],
  billingStorageQueryKey: ["billing", "storage"],
  useBillingSummary: () => ({
    loading: false,
    status: { managedBilling: true, subscription: { status: "active" } },
    usage: { managedAi: true },
  }),
}));
vi.mock("@/components/app-content-header", () => ({ AppContentHeader: () => null }));
vi.mock("@/components/page-heading", () => ({ PageHeading: () => null }));
vi.mock("@/components/billing/usage-section", () => ({ BillingLimits: () => null, UsageSection: () => null }));
vi.mock("@/components/billing/usage-history-section", () => ({ UsageHistorySection: () => null }));
vi.mock("@/components/billing/plan-section", () => ({ PlanSection: () => null }));
vi.mock("@/components/billing/storage-section", () => ({ StorageSection: () => null }));

import BillingPage from "@/app/(app)/billing/page";

let host: HTMLDivElement;
let root: Root;

async function renderWith(search: string) {
  mocks.search = new URLSearchParams(search);
  await act(() => root.render(<BillingPage />));
}

const dialog = () => document.body.querySelector('[role="dialog"]');

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {}, onchange: null, dispatchEvent: () => false,
  }));
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("return from checkout", () => {
  it("welcomes a new subscriber in a dialog, refreshes the plan and cleans the URL", async () => {
    await renderWith("billing=success");
    expect(dialog()?.textContent).toContain(en.Billing.checkoutSuccessTitle);
    expect(dialog()?.textContent).toContain(en.Billing.checkoutSuccessDescription);
    expect(mocks.toast.success).not.toHaveBeenCalled();
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: ["billing", "status"] });
    expect(mocks.replace).toHaveBeenCalledWith("/billing", { scroll: false });

    const button = [...dialog()!.querySelectorAll("button")].find((node) => node.textContent === en.Common.continue);
    await act(async () => button?.click());
    expect(dialog()).toBeNull();
  });

  it("leaves a toast, not the dialog, when the checkout was cancelled", async () => {
    await renderWith("billing=cancelled");
    expect(dialog()).toBeNull();
    expect(mocks.toast).toHaveBeenCalledWith(en.Billing.checkoutCancelled);
    expect(mocks.replace).toHaveBeenCalledWith("/billing", { scroll: false });
  });

  it("opens nothing on a plain visit", async () => {
    await renderWith("");
    expect(dialog()).toBeNull();
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
