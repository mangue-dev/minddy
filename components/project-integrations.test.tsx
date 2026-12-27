// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Integration } from "@/lib/types";
import { ProjectIntegrations } from "./project-integrations";

/** MIN-1238: the owner replaces a key, reads the new one once, and it is gone. */

const h = vi.hoisted(() => ({
  integrations: [] as unknown[],
  regenerate: vi.fn(),
  invalidate: vi.fn(),
  toastError: vi.fn(),
}));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useFormatter: () => ({ dateTime: () => "date" }),
}));
vi.mock("sonner", () => ({ toast: { error: h.toastError, success: vi.fn() } }));
vi.mock("@tanstack/react-query", async (original) => ({
  ...await original<typeof import("@tanstack/react-query")>(),
  useQueryClient: () => ({ invalidateQueries: h.invalidate }),
}));
vi.mock("@/lib/use-integrations-query", () => ({
  useIntegrationsQuery: () => ({ integrations: h.integrations, loading: false }),
}));
vi.mock("@/lib/use-objectives-query", () => ({ useObjectivesQuery: () => ({ objectives: [] }) }));
vi.mock("@/lib/integrations-api", () => ({
  regenerateIntegrationKeyApi: h.regenerate,
  revokeIntegrationApi: vi.fn(),
  updateIntegrationWebhookApi: vi.fn(),
  updateIntegrationObjectiveApi: vi.fn(),
}));
vi.mock("@/components/issue-property-fields", () => ({ ObjectiveValue: () => null }));
vi.mock("@/components/objective-label", () => ({ ObjectiveBadge: () => null }));
vi.mock("@/components/integrations/create-integration-wizard", () => ({ CreateIntegrationWizard: () => null }));
vi.mock("@/components/integrations/webhook-steps", () => ({ DEFAULT_WEBHOOK: {}, useWebhookSteps: () => ({}) }));
vi.mock("@/components/wizard/wizard-dialog", () => ({ WizardDialog: () => null }));
vi.mock("@/components/settings/settings-ui", () => ({
  SettingsGroup: ({ children }: { children: ReactNode }) => createElement("section", null, children),
}));
// The menu's own behavior is Radix's: its items are plain buttons here.
vi.mock("@/components/ui/dropdown-menu", () => {
  const Pass = ({ children }: { children?: ReactNode }) => createElement("div", null, children);
  return {
    DropdownMenu: Pass, DropdownMenuContent: Pass, DropdownMenuSeparator: () => null, DropdownMenuTrigger: () => null,
    DropdownMenuItem: ({ children, onSelect }: { children: ReactNode; onSelect: () => void }) =>
      createElement("button", { onClick: onSelect }, children),
  };
});

const integration = (over: Partial<Integration> = {}) => ({
  id: "i1", name: "Site", kind: "issues", objective_id: null, key_prefix: "mdy_old",
  created_at: "2026-12-01", last_used_at: null, revoked_at: null, webhook_url: null,
  webhook_events: [], webhook_scope: "integration", webhook_last_status: null, webhook_last_at: null,
  ...over,
}) as unknown as Integration;

let root: Root;
let container: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  h.integrations = [integration()];
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

const render = (isOwner = true) =>
  act(() => root.render(createElement(ProjectIntegrations, { projectId: "p1", isOwner })));
const button = (label: string, scope: ParentNode = document.body) =>
  [...scope.querySelectorAll("button")].find((b) => b.textContent === label);
const click = (target: HTMLElement | undefined) => act(async () => target!.click());
const confirmDialog = () => document.querySelector<HTMLElement>('[role="alertdialog"]');
const keyDialog = () => document.querySelector<HTMLElement>('[role="dialog"]');

it.each([
  ["issues", "MINDDY_API_KEY=mdy_new"],
  ["feedback", "MINDDY_FEEDBACK_KEY=mdy_new"],
] as const)("asks first, then shows the new %s key until the dialog closes", async (kind, line) => {
  h.integrations = [integration({ kind })];
  h.regenerate.mockResolvedValue({ integration: integration({ kind }), key: "mdy_new" });
  await render();

  await click(button("integrationRegenerate"));
  expect(confirmDialog()?.textContent).toContain("integrationRegenerateDescription");
  expect(h.regenerate).not.toHaveBeenCalled();

  await click(button("integrationRegenerate", confirmDialog()!));
  expect(h.regenerate).toHaveBeenCalledExactlyOnceWith("p1", "i1");
  expect(keyDialog()?.textContent).toContain(line);
  expect(h.invalidate).toHaveBeenCalled();

  await click(button("integrationKeyDone"));
  expect(document.body.innerHTML).not.toContain("mdy_new");
});

it("warns that webhook signatures change when the integration has a webhook", async () => {
  h.integrations = [integration({ webhook_url: "https://app.example.com/hook" })];
  await render();
  await click(button("integrationRegenerate"));
  expect(confirmDialog()?.textContent).toContain("integrationRegenerateWebhookDescription");
});

it("keeps the confirmation open when the key could not be replaced", async () => {
  h.regenerate.mockRejectedValue(new Error("refused"));
  await render();
  await click(button("integrationRegenerate"));
  await click(button("integrationRegenerate", confirmDialog()!));
  expect(h.toastError).toHaveBeenCalledWith("refused");
  expect(confirmDialog()).not.toBeNull();
  expect(keyDialog()).toBeNull();
});

it.each([
  ["a member", {}, false],
  ["the owner of a revoked integration", { revoked_at: "2026-12-02" }, true],
] as const)("offers nothing to %s", async (_who, over, isOwner) => {
  h.integrations = [integration(over)];
  await render(isOwner);
  expect(button("integrationRegenerate")).toBeUndefined();
});
