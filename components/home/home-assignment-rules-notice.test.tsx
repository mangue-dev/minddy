// @vitest-environment jsdom
import { act } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { projectPath } from "@/lib/app-urls";
import { SMART_ASSIGN_WARNINGS_KEY } from "@/lib/query-keys";
import type { SmartAssignConfigWarning } from "@/lib/types";
import messages from "@/messages/en.json";

/** What the amber mark on "Home" stands for, said on Home (MIN-1370). */

const h = vi.hoisted(() => ({ hasAi: true, hidden: new Set<string>() }));
vi.mock("@/lib/use-ai-availability", () => ({ useAiRoleAvailable: () => h.hasAi }));
vi.mock("@/lib/use-hidden-projects", () => ({ useHiddenProjects: () => ({ hiddenProjectIds: h.hidden }) }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({ projects: [{ id: AURORA, name: "Aurora" }] }) }));
vi.mock("@/components/app-link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

import { HomeAssignmentRulesNotice } from "./home-assignment-rules-notice";

const AURORA = "3f2a9c81-0000-4000-8000-000000000001";
const BOREAL = "7b1d4e52-0000-4000-8000-000000000002";
const warning = (projectId: string, projectName: string, missingCount: number): SmartAssignConfigWarning =>
  ({ projectId, projectName, missingCount, memberCount: 3 });

let host: HTMLDivElement;
let root: Root;

function render(warnings: SmartAssignConfigWarning[]) {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(SMART_ASSIGN_WARNINGS_KEY, { warnings });
  act(() => root.render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={messages}><HomeAssignmentRulesNotice /></NextIntlClientProvider>
    </QueryClientProvider>,
  ));
  return [...host.querySelectorAll("li")];
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  h.hasAi = true;
  h.hidden = new Set();
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("missing assignment rules on Home", () => {
  it("names each project and leads to its Smart Fill settings", () => {
    const rows = render([warning(AURORA, "Old name", 1), warning(BOREAL, "Boreal", 2)]);
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain("1 member out of 3 has no assignment rule in Aurora.");
    expect(rows[1].textContent).toContain("2 members out of 3 have no assignment rule in Boreal.");
    expect(rows.map((row) => row.querySelector("a")?.getAttribute("href"))).toEqual([
      `${projectPath(AURORA)}/settings?tab=smart-fill`,
      `${projectPath(BOREAL)}/settings?tab=smart-fill`,
    ]);
  });

  it("leaves out a project the reader hid", () => {
    h.hidden = new Set([AURORA]);
    const rows = render([warning(AURORA, "Aurora", 1), warning(BOREAL, "Boreal", 1)]);
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain("Boreal");
  });

  it("shows nothing when every rule is written, or without AI", () => {
    expect(render([])).toHaveLength(0);
    h.hasAi = false;
    expect(render([warning(AURORA, "Aurora", 1)])).toHaveLength(0);
    expect(host.textContent).toBe("");
  });
});
