// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  numo: true,
  projects: [] as Array<{ id: string; name: string; owner_id: string }>,
}));

vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}`,
}));
vi.mock("@/lib/use-ai-availability", () => ({ useNumoAvailable: () => h.numo }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "user-1" } }) }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({ projects: h.projects }) }));
vi.mock("@/lib/use-offered-projects", () => ({
  useOfferedProjects: (projects: unknown[]) => projects,
}));
vi.mock("@/lib/use-analytics", () => ({ useAnalytics: () => ({ track: vi.fn() }) }));
vi.mock("@/components/ui/dialog", () => {
  const pass = ({ children }: { children?: ReactNode }) => createElement("div", null, children);
  return {
    Dialog: ({ open, children }: { open: boolean; children: ReactNode }) =>
      open ? createElement("div", null, children) : null,
    DialogContent: pass, DialogHeader: pass, DialogTitle: pass, DialogDescription: pass, DialogFooter: pass,
  };
});
// The wizard's first step as text: its title and the description under it.
vi.mock("@/components/wizard/wizard-dialog", () => ({
  WizardDialog: ({ steps }: { steps: Array<{ title: string; subtitle?: string }> }) =>
    createElement("div", null, `${steps[0].title} ${steps[0].subtitle}`),
}));
vi.mock("@/lib/use-csv-import", () => ({
  useCsvImport: () => ({
    context: null, prepared: null, mapping: null, preview: null,
    aiApplied: false, aiPending: false, importing: false,
    statusCounts: {}, newCategoryCount: 0, hasTitleColumn: false, mappingTouched: false,
    handleFile: vi.fn(), reset: vi.fn(), changeMapping: vi.fn(), resetMapping: vi.fn(), runImport: vi.fn(),
  }),
}));
vi.mock("@/components/import/import-guide", () => ({ ImportGuideBlock: () => null }));
vi.mock("@/components/import/csv-dropzone", () => ({ CsvDropzone: () => null }));
vi.mock("@/components/settings/import-mapping-editor", () => ({ ImportMappingEditor: () => null }));

import { OnboardingImportDialog } from "./onboarding-import-dialog";

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function render() {
  await act(() =>
    root.render(createElement(OnboardingImportDialog, { open: true, onOpenChange: vi.fn(), onImported: vi.fn() })),
  );
  return host.textContent ?? "";
}

// The text that says Numo matches the columns shows only where it can (MIN-1165).
describe.each([
  ["without a project of one's own", [] as typeof h.projects],
  ["in the import wizard", [{ id: "project-1", name: "Project", owner_id: "user-1" }]],
])("the import step %s", (_where, projects) => {
  it("promises Numo's column matching with AI", async () => {
    h.numo = true;
    h.projects = projects;
    const text = await render();
    expect(text).toContain("Onboarding.importDesc");
    expect(text).not.toContain("Onboarding.importDescNoAi");
  });

  it("does not mention Numo without AI", async () => {
    h.numo = false;
    h.projects = projects;
    const text = await render();
    expect(text).toContain("Onboarding.importDescNoAi");
  });
});
