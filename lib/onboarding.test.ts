import { describe, expect, it } from "vitest";
import {
  ONBOARDING_DISMISSED_META_KEY, ONBOARDING_STARTED_META_KEY,
  ONBOARDING_STEPS_META_KEY, ONBOARDING_VERSION_META_KEY,
  ONBOARDING_STEPS, opensFirstIssue, readAcknowledgedSteps, resolveOnboardingState, tourDestination, withAcknowledgedStep,
} from "@/lib/onboarding";

const FRESH = { meta: null, projectCount: 0, issueCount: 0 };
const STARTED = { [ONBOARDING_STARTED_META_KEY]: true, [ONBOARDING_VERSION_META_KEY]: 3 };
const resolve = (steps: string[], signals = {}) => resolveOnboardingState({
  ...FRESH, ...signals, meta: { ...STARTED, [ONBOARDING_STEPS_META_KEY]: steps },
});
const completed = (state: ReturnType<typeof resolveOnboardingState>) => state.steps.filter((step) => step.completed).map((step) => step.id);

describe("resolveOnboardingState", () => {
  it("offers five optional steps to an empty new account", () => {
    const state = resolveOnboardingState(FRESH);
    expect(state.steps.map((step) => step.id)).toEqual(["project", "tickets", "invite", "numo", "mcp"]);
    expect(state.currentStepId).toBe("project");
    expect(state.completedCount).toBe(0);
    expect(state.visible).toBe(true);
    expect(state.needsStartStamp).toBe(true);
  });

  it("leaves out what a reader everywhere cannot do (MIN-1105)", () => {
    const state = resolve([], { projectCount: 1, issueCount: 0, canContribute: false });
    expect(state.steps.map((step) => step.id)).toEqual(["project", "numo"]);
    expect(completed(state)).toEqual(["project"]);
    expect(state.currentStepId).toBe("numo");
    expect(state.totalCount).toBe(2);
  });

  it("does not tick the tickets step for a joined project's existing tickets", () => {
    // The count is the person's own tickets: joining a busy project adds none.
    const state = resolve([], { projectCount: 1, issueCount: 0 });
    expect(completed(state)).toEqual(["project"]);
    expect(state.currentStepId).toBe("tickets");
  });

  it("keeps a started account eligible after creating its project and issues", () => {
    const state = resolve([], { projectCount: 1, issueCount: 3 });
    expect(completed(state)).toEqual(["project", "tickets"]);
    expect(state.currentStepId).toBe("invite");
    expect(state.currentStepNumber).toBe(3);
    expect(state.visible).toBe(true);
    expect(state.needsStartStamp).toBe(false);
  });

  it("allows an empty project and every other step to be skipped", () => {
    const state = resolve([...ONBOARDING_STEPS]);
    expect(state.allComplete).toBe(true);
    expect(state.currentStepId).toBeNull();
    expect(state.visible).toBe(false);
  });

  it("does not treat having AI as Numo discovery", () => {
    expect(completed(resolve([], { hasAi: true }))).toEqual([]);
  });

  it("leaves the Numo step out of the journey of an account without AI (MIN-851)", () => {
    const state = resolve(["project", "tickets", "invite", "mcp"], { hasAi: false });
    expect(state.steps.map((step) => step.id)).not.toContain("numo");
    expect(state.allComplete).toBe(true);
  });

  it("leaves the invite step out on an instance nobody else can reach (MIN-1166)", () => {
    const state = resolve([], { projectCount: 1, issueCount: 3, canInvite: false });
    expect(state.steps.map((step) => step.id)).toEqual(["project", "tickets", "numo", "mcp"]);
    expect(state.currentStepId).toBe("numo");
    expect(state.currentStepNumber).toBe(3);
  });

  it("requires explicit Numo discovery even after completing the other new steps", () => {
    const state = resolve(["project", "tickets", "invite", "mcp"]);
    expect(state.currentStepId).toBe("numo");
    expect(state.allComplete).toBe(false);
  });

  it("does not complete earlier steps when a later step is selected", () => {
    expect(completed(resolve(["mcp"]))).toEqual(["mcp"]);
    expect(completed(resolve(["numo"]))).toEqual(["numo"]);
  });

  it("keeps completed legacy four- and five-step journeys closed", () => {
    for (const steps of [["mcp"], ["import", "mcp"], ["issue", "import", "mcp", "key"], ["project", "tickets", "mcp", "cycles"]]) {
      const state = resolveOnboardingState({
        ...FRESH, projectCount: 1, issueCount: 12,
        meta: { onboarding_started: true, onboarding_steps: steps },
      });
      expect(state.allComplete).toBe(true);
      expect(state.visible).toBe(false);
    }
  });

  it("preserves legacy ticket and API-key acknowledgments", () => {
    for (const legacy of ["issue", "import", "mcp"]) {
      const state = resolveOnboardingState({ ...FRESH, meta: { onboarding_started: true, onboarding_steps: [legacy, "key"] } });
      expect(completed(state)).toContain("tickets");
      expect(completed(state)).toContain("numo");
    }
  });

  it("respects dismissal without erasing the calculated progress", () => {
    const state = resolveOnboardingState({ ...FRESH, meta: { [ONBOARDING_DISMISSED_META_KEY]: true } });
    expect(state.visible).toBe(false);
    expect(state.needsStartStamp).toBe(false);
    expect(state.currentStepId).toBe("project");
  });

  it("does not introduce onboarding to established accounts", () => {
    for (const signals of [{ projectCount: 1 }, { projectCount: 4, issueCount: 120 }]) {
      const state = resolveOnboardingState({ ...FRESH, ...signals });
      expect(state.eligible).toBe(false);
      expect(state.visible).toBe(false);
      expect(state.needsStartStamp).toBe(false);
    }
  });

  it("keeps a finished version-2 journey finished, and a version-2 Numo step to do (MIN-1105)", () => {
    const v2 = (steps: string[]) => resolveOnboardingState({
      ...FRESH, projectCount: 1, issueCount: 2,
      meta: { [ONBOARDING_STARTED_META_KEY]: true, [ONBOARDING_VERSION_META_KEY]: 2, [ONBOARDING_STEPS_META_KEY]: steps },
    });
    expect(v2(["numo", "mcp"]).allComplete).toBe(true);
    // Mid-journey in version 2: neither Numo nor inviting is ticked for them.
    expect(v2(["mcp"]).currentStepId).toBe("invite");
    expect(completed(v2(["mcp"]))).toEqual(["project", "tickets", "mcp"]);
  });

  it("reads malformed metadata defensively", () => {
    for (const raw of [null, "mcp", ["unknown", 42, null]]) {
      const state = resolveOnboardingState({ ...FRESH, meta: { onboarding_steps: raw } });
      expect(state.totalCount).toBe(5);
      expect(state.completedCount).toBe(0);
      expect(state.visible).toBe(true);
    }
    expect([...readAcknowledgedSteps({ ...STARTED, onboarding_steps: ["unknown", 42, "numo"] })]).toEqual(["numo"]);
  });

  describe("the instance step (MIN-1167)", () => {
    it("comes first for the administrator of an instance still to set up", () => {
      const state = resolveOnboardingState({ ...FRESH, instanceSetup: "pending" });
      expect(state.steps.map((step) => step.id)).toEqual(["instance", "project", "tickets", "invite", "numo", "mcp"]);
      expect(state.currentStepId).toBe("instance");
    });

    it("is left out on minddy Cloud and for a member who is not an administrator", () => {
      for (const instanceSetup of [null, undefined]) {
        const state = resolveOnboardingState({ ...FRESH, instanceSetup });
        expect(state.steps.map((step) => step.id)).not.toContain("instance");
      }
    });

    it("is left out for an administrator arriving once another one closed it", () => {
      const state = resolveOnboardingState({ ...FRESH, instanceSetup: "done" });
      expect(state.steps.map((step) => step.id)).not.toContain("instance");
      expect(state.currentStepId).toBe("project");
    });

    it("stays done in the journey of the administrator who put it off", () => {
      const state = resolve(["instance"], { instanceSetup: "done" });
      expect(completed(state)).toEqual(["instance"]);
      expect(state.currentStepId).toBe("project");
    });

    it("does not send an account already working in projects back to it", () => {
      const state = resolve(["project"], { projectCount: 1, instanceSetup: "pending" });
      expect(state.steps.map((step) => step.id)).not.toContain("instance");
    });
  });

  describe("the two-factor step (MIN-1223)", () => {
    const ids = (state: ReturnType<typeof resolveOnboardingState>) => state.steps.map((step) => step.id);

    it("comes right before the instance step for an administrator without a second factor", () => {
      const state = resolveOnboardingState({ ...FRESH, instanceSetup: "pending", needsTwoFactor: true });
      expect(ids(state)).toEqual(["twoFactor", "instance", "project", "tickets", "invite", "numo", "mcp"]);
      expect(state.currentStepId).toBe("twoFactor");
    });

    it("is left out where no second factor is missing", () => {
      expect(ids(resolveOnboardingState({ ...FRESH, instanceSetup: "pending" }))).not.toContain("twoFactor");
      expect(ids(resolveOnboardingState(FRESH))).not.toContain("twoFactor");
    });

    it("leads to the instance step once two-factor authentication is on", () => {
      const state = resolve(["twoFactor"], { instanceSetup: "pending", needsTwoFactor: false });
      expect(completed(state)).toEqual(["twoFactor"]);
      expect(state.currentStepId).toBe("instance");
    });

    it("skips the instance step, which nothing could be changed in, once it is put off", () => {
      const state = resolve(["twoFactor"], { instanceSetup: "pending", needsTwoFactor: true });
      expect(ids(state)).not.toContain("instance");
      expect(state.currentStepId).toBe("project");
    });

    it("is offered to an administrator joining an instance already set up", () => {
      const state = resolveOnboardingState({ ...FRESH, instanceSetup: "done", needsTwoFactor: true });
      expect(ids(state)).toEqual(["twoFactor", "project", "tickets", "invite", "numo", "mcp"]);
    });

    it("does not send an account already working in projects back to it", () => {
      const state = resolve(["project"], { projectCount: 1, instanceSetup: "pending", needsTwoFactor: true });
      expect(ids(state)).not.toContain("twoFactor");
    });
  });
});

describe("withAcknowledgedStep", () => {
  it("adds steps in canonical order without duplicates, unknown or retired ids", () => {
    const meta = { ...STARTED, onboarding_steps: ["cycles", "mcp", "unknown"] };
    expect(withAcknowledgedStep(meta, "numo")).toEqual(["numo", "mcp"]);
    expect(withAcknowledgedStep(meta, "mcp")).toEqual(["mcp"]);
  });

  it("migrates retired acknowledgments when saving another step", () => {
    expect(withAcknowledgedStep({ onboarding_steps: ["import", "key"] }, "mcp")).toEqual(["tickets", "numo", "mcp"]);
    expect(withAcknowledgedStep({ onboarding_steps: ["mcp"] }, "numo")).toEqual(["tickets", "numo", "mcp"]);
  });
});

describe("tourDestination (MIN-1105)", () => {
  const owned = { id: "11111111-1111-4111-8111-111111111111", key: "OWN", owner_id: "me", created_at: "2026-12-01T00:00:00Z" };
  const newer = { id: "22222222-2222-4222-8222-222222222222", key: "NEW", owner_id: "me", created_at: "2026-12-09T00:00:00Z" };
  const joined = { id: "33333333-3333-4333-8333-333333333333", key: "JOI", owner_id: "other", created_at: "2026-12-10T00:00:00Z" };

  it("ends in the project joined from the tour", () => {
    expect(tourDestination([owned, joined], joined.id, "me")).toMatch(/^\/projects\/joi-/);
  });

  it("else in the newest project the person owns, then any project, then Home", () => {
    expect(tourDestination([owned, newer, joined], null, "me")).toMatch(/^\/projects\/new-/);
    expect(tourDestination([joined], null, "me")).toMatch(/^\/projects\/joi-/);
    expect(tourDestination([], null, "me")).toBe("/home");
  });
});

describe("opensFirstIssue (MIN-1188)", () => {
  const steps = (meta: Record<string, unknown>, projectCount: number) =>
    resolveOnboardingState({ meta: { onboarding_started: true, onboarding_version: 3, ...meta }, projectCount, issueCount: 0 }).steps;

  it("opens the dialog while the issue step is still to do", () => {
    expect(opensFirstIssue(steps({}, 0), false)).toBe(true);
    expect(opensFirstIssue(steps({}, 1), false)).toBe(true);
  });

  it("not for a project that starts from an import", () => {
    expect(opensFirstIssue(steps({}, 1), true)).toBe(false);
  });

  it("not once the issue step is done or skipped, nor for a reader everywhere", () => {
    expect(opensFirstIssue(steps({ onboarding_steps: ["project", "tickets"] }, 1), false)).toBe(false);
    const reader = resolveOnboardingState({
      meta: { onboarding_started: true }, projectCount: 1, issueCount: 0, canContribute: false,
    }).steps;
    expect(opensFirstIssue(reader, false)).toBe(false);
  });
});
