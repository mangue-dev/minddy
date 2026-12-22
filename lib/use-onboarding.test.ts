// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useOnboarding, type UseOnboardingResult } from "@/lib/use-onboarding";

const mocks = vi.hoisted(() => ({
  auth: {
    user: null as null | {
      id: string;
      user_metadata: Record<string, unknown>;
    },
    updateUserMetadata: vi.fn().mockResolvedValue(undefined),
  },
  projects: {
    projects: [] as Array<{ id: string }>,
    loading: true,
  },
  summary: {
    counts: { created: 0 },
    loading: true,
  },
  analytics: {
    track: vi.fn(),
    setPersonProperties: vi.fn(),
  },
  captureException: vi.fn(),
  ai: {
    source: "own_key" as const,
    loading: false,
    serves: () => true,
    runs: () => true,
  },
  instanceSetup: {
    step: null as "pending" | "done" | null,
    needsTwoFactor: false,
    loading: false,
    complete: vi.fn().mockResolvedValue(undefined),
  },
}));

// With AI, as these suites assume (MIN-851), unless a test changes it.
vi.mock("@/lib/use-ai-availability", async () => ({
  ...(await import("@/test/ai-available-mock")).aiAvailableModule,
  useAiAvailability: () => mocks.ai,
}));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => mocks.projects }));
vi.mock("@/lib/use-home-summary-query", () => ({
  useHomeSummaryQuery: () => mocks.summary,
}));
vi.mock("@/lib/use-instance-setup", () => ({ useInstanceSetup: () => mocks.instanceSetup }));
vi.mock("@/lib/use-analytics", () => ({ useAnalytics: () => mocks.analytics }));
vi.mock("@/lib/analytics", () => ({ captureClientException: mocks.captureException }));
vi.mock("next-intl", () => ({ useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}` }));
vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: { error: vi.fn() },
}));

let latest: UseOnboardingResult | null = null;

function OnboardingHarness() {
  latest = useOnboarding();
  return null;
}

describe("useOnboarding", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (window as typeof window & { IS_REACT_ACT_ENVIRONMENT: boolean })
      .IS_REACT_ACT_ENVIRONMENT = true;
    mocks.auth.user = {
      id: "user-1",
      user_metadata: { onboarding_started: true, onboarding_version: 3 },
    };
    mocks.auth.updateUserMetadata.mockReset().mockResolvedValue(undefined);
    mocks.projects.projects = [];
    mocks.projects.loading = true;
    mocks.summary.counts = { created: 0 };
    mocks.summary.loading = true;
    mocks.analytics.track.mockClear();
    mocks.analytics.setPersonProperties.mockClear();
    mocks.ai.loading = false;
    mocks.instanceSetup.step = null;
    mocks.instanceSetup.needsTwoFactor = false;
    mocks.instanceSetup.loading = false;
    mocks.instanceSetup.complete.mockReset().mockResolvedValue(undefined);
    latest = null;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    delete (window as typeof window & { IS_REACT_ACT_ENVIRONMENT?: boolean })
      .IS_REACT_ACT_ENVIRONMENT;
  });

  function renderHook() {
    act(() => root.render(createElement(OnboardingHarness)));
  }

  it("does not expose the onboarding checklist before account signals are loaded", () => {
    renderHook();

    expect(latest?.loading).toBe(true);
    expect(latest?.visible).toBe(true);
    expect(latest?.showChecklist).toBe(false);
  });

  it("leaves the Numo step out while AI availability loads (MIN-1165)", () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    mocks.ai.loading = true;

    renderHook();

    expect(latest?.loading).toBe(true);
    expect(latest?.steps.map((step) => step.id)).not.toContain("numo");

    mocks.ai.loading = false;
    renderHook();

    expect(latest?.loading).toBe(false);
    expect(latest?.steps.map((step) => step.id)).toContain("numo");
  });

    it("exposes the onboarding checklist once an eligible account is fully loaded", () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;

    renderHook();

    expect(latest?.loading).toBe(false);
    expect(latest?.showChecklist).toBe(true);
  });

  it("keeps earlier optimistic acknowledgments in subsequent metadata writes", async () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    renderHook();
    await act(async () => { await latest!.acknowledgeStep("mcp"); });
    await act(async () => { await latest!.acknowledgeStep("numo"); });
    expect(mocks.auth.updateUserMetadata).toHaveBeenLastCalledWith({
      onboarding_version: 3, onboarding_steps: ["numo", "mcp"],
    });
    expect(latest!.steps.find((step) => step.id === "tickets")!.completed).toBe(false);
  });

  it("rolls back the completion screen when saving the last step fails", async () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    mocks.auth.user!.user_metadata.onboarding_steps = ["project", "tickets", "invite", "numo"];
    let rejectWrite!: (error: Error) => void;
    mocks.auth.updateUserMetadata.mockImplementationOnce(() => new Promise((_, reject) => { rejectWrite = reject; }));
    renderHook();
    let saving!: Promise<void>;
    act(() => { saving = latest!.acknowledgeStep("mcp"); });
    expect(latest!.finalScreen).toBe(true);
    await act(async () => { rejectWrite(new Error("Save failed")); await saving; });
    expect(latest!.finalScreen).toBe(false);
    expect(latest!.currentStepId).toBe("mcp");
    expect(latest!.showChecklist).toBe(true);
  });

  it("says a failed save in the catalog's words and reports it without its message (MIN-1064)", async () => {
    const { toast } = await import("sonner");
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    const aborted = Object.assign(new Error("Fetch is aborted"), { name: "AuthRetryableFetchError" });
    mocks.auth.updateUserMetadata.mockRejectedValueOnce(aborted);
    renderHook();
    await act(async () => { await latest!.acknowledgeStep("numo"); });
    expect(toast.error).toHaveBeenLastCalledWith("Onboarding.saveFailed");
    expect(mocks.captureException).toHaveBeenLastCalledWith(aborted, {
      source: "onboarding", action: "acknowledge", error_name: "AuthRetryableFetchError", step: "numo",
    });
    expect(latest!.steps.find((step) => step.id === "numo")!.completed).toBe(false);
  });

  it("restores the checklist if dismissal cannot be saved", async () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    mocks.auth.updateUserMetadata.mockRejectedValueOnce(new Error("Save failed"));
    renderHook();
    await act(async () => { await latest!.dismiss(); });
    expect(latest!.showChecklist).toBe(true);
  });

  it("brings the completion screen back if its dismissal cannot be saved", async () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    mocks.auth.user!.user_metadata.onboarding_steps = ["project", "tickets", "invite", "numo"];
    renderHook();
    await act(async () => { await latest!.acknowledgeStep("mcp"); });
    expect(latest!.finalScreen).toBe(true);
    mocks.auth.updateUserMetadata.mockRejectedValueOnce(new Error("Save failed"));
    await act(async () => { await latest!.dismiss(); });
    expect(latest!.finalScreen).toBe(true);
    expect(latest!.showChecklist).toBe(true);
  });

  it("shows completion once and closes it without a dismissal analytics event", async () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    mocks.auth.user!.user_metadata.onboarding_steps = ["project", "tickets", "invite", "numo"];
    renderHook();
    await act(async () => { await latest!.acknowledgeStep("mcp"); });
    expect(latest!.finalScreen).toBe(true);
    expect(mocks.analytics.track.mock.calls.filter(([event]) => event === "onboarding_completed")).toHaveLength(1);
    await act(async () => { await latest!.finish(); });
    expect(latest!.showChecklist).toBe(false);
    expect(mocks.analytics.track.mock.calls.some(([event]) => event === "onboarding_dismissed")).toBe(false);
  });


  // MIN-1106: an account complete before the stamp existed is stamped without
  // an event, so the funnel gets no burst of historical completions.
  it("stamps an account already complete on load without sending onboarding_completed", async () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    mocks.auth.user!.user_metadata = {
      onboarding_started: true,
      onboarding_version: 3,
      onboarding_steps: ["project", "tickets", "invite", "numo", "mcp"],
    };
    renderHook();
    expect(mocks.analytics.track.mock.calls.some(([event]) => event === "onboarding_completed")).toBe(false);
    const stamp = mocks.auth.updateUserMetadata.mock.calls
      .map(([patch]) => patch as Record<string, unknown>)
      .find((patch) => "onboarding_completed_at" in patch);
    expect(stamp?.onboarding_completed_at).toEqual(expect.any(String));

    // The next load of the app reads the stamp back from the account.
    act(() => root.unmount());
    mocks.analytics.track.mockClear();
    mocks.auth.user = { id: "user-1", user_metadata: { ...mocks.auth.user!.user_metadata, ...stamp } };
    root = createRoot(container);
    renderHook();
    expect(mocks.analytics.track.mock.calls.some(([event]) => event === "onboarding_completed")).toBe(false);
  });


  it("stamps a fresh account with the current onboarding version", async () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    mocks.auth.user!.user_metadata = {};
    await act(async () => { renderHook(); });
    expect(mocks.auth.updateUserMetadata).toHaveBeenCalledWith({
      onboarding_started: true, onboarding_version: 3, onboarding_steps: [],
    });
    expect(latest!.showChecklist).toBe(true);
  });

  it("preserves legacy progress when stamping an unstamped account", async () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    mocks.auth.user!.user_metadata = { onboarding_steps: ["mcp"] };
    await act(async () => { renderHook(); });
    expect(mocks.auth.updateUserMetadata).toHaveBeenCalledWith({
      onboarding_started: true, onboarding_version: 3, onboarding_steps: ["tickets", "mcp"],
    });
    expect(latest!.steps.find((step) => step.id === "tickets")!.completed).toBe(true);
  });

  it("opens the tour of a self-hosted instance's administrator on its setup (MIN-1167)", () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    mocks.instanceSetup.step = "pending";
    renderHook();
    expect(latest!.currentStepId).toBe("instance");
    expect(latest!.steps.map((step) => step.id)).toEqual(["instance", "project", "tickets", "invite", "numo", "mcp"]);
  });

  it("waits for the instance setup before showing the tour", () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    mocks.instanceSetup.loading = true;
    renderHook();
    expect(latest!.showChecklist).toBe(false);
  });

  it("closes the instance step for every administrator when it is put off", async () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    mocks.instanceSetup.step = "pending";
    renderHook();
    await act(async () => { await latest!.acknowledgeStep("instance"); });
    expect(mocks.instanceSetup.complete).toHaveBeenCalledTimes(1);
    expect(mocks.auth.updateUserMetadata).toHaveBeenCalledWith(expect.objectContaining({
      onboarding_steps: ["instance"],
    }));
    expect(latest!.currentStepId).toBe("project");
  });

  it("leaves the instance open for the other administrators when two-factor authentication is put off (MIN-1223)", async () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    mocks.instanceSetup.step = "pending";
    mocks.instanceSetup.needsTwoFactor = true;
    renderHook();
    expect(latest!.currentStepId).toBe("twoFactor");
    await act(async () => { await latest!.acknowledgeStep("twoFactor"); });
    expect(mocks.instanceSetup.complete).not.toHaveBeenCalled();
    expect(latest!.currentStepId).toBe("project");
  });

  it("does not close the instance step when another step is acknowledged", async () => {
    mocks.projects.loading = false;
    mocks.summary.loading = false;
    renderHook();
    await act(async () => { await latest!.acknowledgeStep("project"); });
    expect(mocks.instanceSetup.complete).not.toHaveBeenCalled();
  });
});
