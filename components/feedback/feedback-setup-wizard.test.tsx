// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { WizardStep } from "@/components/wizard/wizard-dialog";

const mocks = vi.hoisted(() => ({ canShare: true, patchBoard: vi.fn() }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }));
vi.mock("@/lib/use-public-reachability", () => ({ useCanShareLinks: () => mocks.canShare }));
vi.mock("@/lib/use-capability", () => ({ useCapability: () => "available" }));
vi.mock("@/lib/use-integrations-query", () => ({ useIntegrationsQuery: () => ({ integrations: [] }) }));
vi.mock("@/components/agent/use-project-build", () => ({ useProjectBuild: () => ({}) }));
vi.mock("@/components/agent/build-button", () => ({ BuildButton: () => null }));
vi.mock("@/components/ai-elements/dictate-button", () => ({ DictateButton: () => null }));
vi.mock("@/components/reachability-note", () => ({ ReachabilityNote: () => null }));
vi.mock("@/components/feedback/feedback-settings-shared", () => ({
  BoardAccentRow: () => null, BoardFeedbackRows: () => null, FeedbackTranslationGroup: () => null,
  NumoReviewGroup: () => null, SettingsRows: () => null, feedbackSettingsKey: () => [],
  useFeedbackBoardSettings: () => ({ board: null, isPending: false, patchBoard: mocks.patchBoard, post: vi.fn() }),
}));
vi.mock("@/components/wizard/wizard-dialog", () => ({
  WizardDialog: ({ steps, stepIndex, onSubmit }: {
    steps: WizardStep[]; stepIndex: number; onSubmit: (id: string) => void;
  }) => <button data-steps={steps.map(({ id }) => id).join()} data-step={steps[stepIndex].id}
    onClick={() => onSubmit(steps[stepIndex].id)} />,
}));

import { FeedbackSetupWizard } from "./feedback-setup-wizard";

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  mocks.canShare = true;
  mocks.patchBoard.mockReset().mockResolvedValue(true);
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const render = () => act(() => root.render(
  <FeedbackSetupWizard projectId="p" isOwner open onOpenChange={() => {}} />));
const button = () => host.querySelector("button")!;

it("asks how feedback arrives where visitors can open the board", async () => {
  await render();
  expect(button().dataset.step).toBe("type");
  await act(async () => button().click());
  expect(mocks.patchBoard).toHaveBeenCalledExactlyOnceWith({ enabled: true, show_feedback: true });
});

it("goes straight to the API on a local instance, and never turns a board on (MIN-1297)", async () => {
  mocks.canShare = false;
  await render();
  expect(button().dataset.steps).toBe("review,placement,done");
  await act(async () => button().click());
  expect(button().dataset.step).toBe("placement");
  expect(mocks.patchBoard).not.toHaveBeenCalled();
});
