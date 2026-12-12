import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  summary: {
    loading: false,
    planId: "cloud",
    status: {
      managedBilling: true,
      stripeConfigured: true,
      adminOverride: {
        expiresAt: "2026-09-29T12:00:00.000Z",
        basePlanId: "cloud",
      } as { expiresAt: string | null; basePlanId: "cloud" },
      subscription: {
        status: "active",
        cancelAtPeriodEnd: false,
        currentPeriodEnd: "2026-09-10T12:00:00.000Z",
      } as {
        status: string;
        cancelAtPeriodEnd: boolean;
        currentPeriodEnd: string | null;
      } | null,
    },
  },
}));

// With AI, as these suites assume (MIN-851).
vi.mock("@/lib/use-ai-availability", async () =>
  (await import("@/test/ai-available-mock")).aiAvailableModule);
vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () =>
    (key: string, values?: Record<string, unknown>) =>
      values ? `${key} ${Object.values(values).join(" ")}` : key,
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock("@/lib/use-billing-query", () => ({
  billingStatusQueryKey: ["billing", "status"],
  useBillingSummary: () => mocks.summary,
}));

// Stubs for the UI primitives the component under test renders.
const uiStubs = vi.hoisted(() => {
  let value: Promise<Record<string, unknown>> | undefined;
  return () => (value ??= (async () => {
  const React = await import("react");
  const Container = ({ children }: { children?: React.ReactNode }) =>
    React.createElement(React.Fragment, null, children);
  const Button = ({
    children,
    size: _size,
    variant: _variant,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    size?: string;
    variant?: string;
  }) => React.createElement("button", props, children);

  return {
    AlertDialog: Container,
    AlertDialogAction: Button,
    AlertDialogCancel: Button,
    AlertDialogContent: Container,
    AlertDialogDescription: Container,
    AlertDialogFooter: Container,
    AlertDialogHeader: Container,
    AlertDialogTitle: Container,
    Button,
    cn: (...values: Array<string | false | null | undefined>) =>
      values.filter(Boolean).join(" "),
    toast: { error: vi.fn(), success: vi.fn() },
  };
})());
});
vi.mock("@/components/ui/alert-dialog", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), AlertDialog: stubs.AlertDialog, AlertDialogAction: stubs.AlertDialogAction, AlertDialogCancel: stubs.AlertDialogCancel, AlertDialogContent: stubs.AlertDialogContent, AlertDialogDescription: stubs.AlertDialogDescription, AlertDialogFooter: stubs.AlertDialogFooter, AlertDialogHeader: stubs.AlertDialogHeader, AlertDialogTitle: stubs.AlertDialogTitle };
});
vi.mock("@/components/ui/button", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), Button: stubs.Button };
});
vi.mock("sonner", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), toast: stubs.toast };
});

const { PlanSection } = await import("@/components/billing/plan-section");

describe("PlanSection admin override", () => {
  beforeEach(() => {
    mocks.summary.status.adminOverride = {
      expiresAt: "2026-09-29T12:00:00.000Z",
      basePlanId: "cloud",
    };
    mocks.summary.status.subscription = {
      status: "active",
      cancelAtPeriodEnd: false,
      currentPeriodEnd: "2026-09-10T12:00:00.000Z",
    };
  });

  it("replaces plan cards with the temporary override details", () => {
    const html = renderToStaticMarkup(createElement(PlanSection));

    expect(html).toContain("adminOverrideTitle");
    expect(html).toContain("adminOverrideTemporaryDescription");
    expect(html).toContain("planCloud");
    expect(html).toContain("manageSubscription");
    expect(html).not.toContain("billingMonthly");
    expect(html).not.toContain("planDescFree");
  });

  it("shows an unlimited override without subscription management", () => {
    mocks.summary.status.adminOverride.expiresAt = null;
    mocks.summary.status.subscription = null;

    const html = renderToStaticMarkup(createElement(PlanSection));

    expect(html).toContain("adminOverrideUnlimitedDescription");
    expect(html).not.toContain("manageSubscription");
    expect(html).not.toContain("billingMonthly");
  });
});
