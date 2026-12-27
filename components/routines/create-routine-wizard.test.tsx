// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MONTHLY_CADENCE, WEEKLY_CADENCE } from "@/lib/routine-schedule";
import type { ShownWorkflow } from "@/lib/workflows/use-workflows";
import { CreateRoutineWizard, type RoutineStart } from "./create-routine-wizard";

const SETTINGS = { cli: "claude", deviceId: "d1", model: null, effort: null, fastMode: false, worktree: true, catchUp: true };
const create = vi.hoisted(() => vi.fn());

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key, useLocale: () => "en" }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({ projects: [{ id: "p1", owner_id: "u1", name: "Aurora" }] }) }));
vi.mock("@/lib/use-offered-projects", () => ({ useOfferedProjects: (projects: unknown[]) => projects }));
vi.mock("@/lib/use-routine-spend-cap-available", () => ({ useRoutineSpendCapAvailable: () => false }));
vi.mock("@/lib/use-week-start", () => ({ useWeekStart: () => 1 }));
vi.mock("@/lib/routines-api", () => ({ createRoutineApi: create, runRoutineNowApi: vi.fn() }));
vi.mock("@/components/routines/routine-prompt-field", () => ({
  RoutinePromptField: ({ value }: { value: string }) => <p data-prompt>{value}</p>,
}));
vi.mock("@/components/routines/routine-schedule-fields", () => ({ RoutineScheduleFields: () => null }));
vi.mock("./routine-trigger-fields", () => ({ RoutineTriggerFields: () => null }));
vi.mock("@/components/routines/routine-code-fields", () => ({
  RoutineModeTabs: ({ mode }: { mode: string }) => <p data-mode>{mode}</p>,
  RoutineCodeFields: () => null,
  RoutineCatchUpRow: () => null,
  useRoutineCode: () => ({ settings: SETTINGS, missing: null }),
}));
// The shell's own animation and stepper are not what is tested: the current step and its button are.
vi.mock("@/components/wizard/wizard-dialog", () => ({
  WizardDialog: ({ steps, stepIndex, onSubmit }: {
    steps: { id: string; content: ReactNode; submitDisabled?: boolean }[]; stepIndex: number; onSubmit: (id: string) => void;
  }) => (
    <div data-step={steps[stepIndex].id}>
      {steps[stepIndex].content}
      <button data-next disabled={steps[stepIndex].submitDisabled} onClick={() => onSubmit(steps[stepIndex].id)} />
    </div>
  ),
}));

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  create.mockReset();
  create.mockResolvedValue({ routine: { id: "r1", title: "Routine" } });
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const open = (start?: RoutineStart) => act(() => root.render(
  <CreateRoutineWizard open onOpenChange={() => {}} initialProjectId="p1" start={start} onCreated={() => {}} />));
const next = () => act(async () => host.querySelector<HTMLElement>("[data-next]")!.click());
const text = (selector: string) => host.querySelector(selector)?.textContent;

it("creates a code agent's routine from an example, at the example's time", async () => {
  await open({ prompt: "Update the dependencies", mode: "code", schedule: { ...WEEKLY_CADENCE, hour: 17, weekdays: [5] } });
  expect(text("[data-mode]")).toBe("code");
  expect(text("[data-prompt]")).toBe("Update the dependencies");
  await next();
  expect(host.querySelector('[data-step="agent"]')).not.toBeNull();
  await next();
  await next();
  expect(create).toHaveBeenCalledWith(expect.objectContaining({
    projectId: "p1", prompt: "Update the dependencies", code: SETTINGS, trigger: { type: "schedule" },
    frequency: "weekly", hour: 17, minute: 0, weekdays: [5], daysOfMonth: [],
  }));
  expect(create.mock.calls[0][0]).not.toHaveProperty("workflow");
});

it("creates a monthly routine that follows a workflow", async () => {
  const workflow: ShownWorkflow = {
    id: "security-review", own: null, title: "Security review", summary: "Looks for flaws.", icon: "shield", category: "check",
    result: "", changesCode: true, repeatable: true, steps: [],
  };
  await open({ workflow, schedule: MONTHLY_CADENCE });
  expect(text("[data-prompt]")).toBe("Looks for flaws.");
  await next();
  await next();
  await next();
  expect(create).toHaveBeenCalledWith(expect.objectContaining({
    workflow: "security-review", code: SETTINGS, frequency: "monthly", daysOfMonth: [1], weekdays: [],
  }));
});

it("starts blank, on Numo and Monday morning", async () => {
  await open();
  expect(text("[data-mode]")).toBe("chat");
  expect(text("[data-prompt]")).toBe("");
  expect(host.querySelector<HTMLButtonElement>("[data-next]")!.disabled).toBe(true);
});
