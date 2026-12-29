// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { RoutineTrigger } from "@/lib/routine-triggers";
import { RoutineTriggerFields, RoutineTriggerSummary } from "./routine-trigger-fields";

vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => (key: string, values?: Record<string, string>) =>
    values ? `${key}(${Object.values(values).join(", ")})` : namespace === "Status" ? `status:${key}` : key,
}));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: undefined, isPending: false, isError: false }) }));
vi.mock("@/lib/use-members-query", () => ({ useMembersQuery: () => ({ members: [], loading: false }) }));
vi.mock("@/lib/use-categories-query", () => ({ useCategoriesQuery: () => ({ categories: [] }) }));
vi.mock("@/lib/use-pages-query", () => ({ usePagesQuery: () => ({ pages: [], loading: false, error: null }) }));
vi.mock("@/components/settings/help-hint", () => ({ HelpHint: ({ children }: { children: ReactNode }) => <span data-help>{children}</span> }));
// A native select stands in for the menu: the choices and what they change are what is tested.
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: { value: string; onValueChange: (value: string) => void; children: ReactNode }) => (
    <select value={value} onChange={event => onValueChange(event.target.value)}>{children}</select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => children,
  SelectItem: ({ value }: { value: string }) => <option value={value}>{value}</option>,
}));

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const show = async (value: RoutineTrigger) => {
  const onChange = vi.fn();
  await act(() => root.render(<RoutineTriggerFields projectId="p1" value={value} onChange={onChange} />));
  return onChange;
};
const choose = (select: Element, value: string) => act(() => {
  (select as HTMLSelectElement).value = value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
});

it("offers an emptied column, on Todo at first, and keeps the delay", async () => {
  const onChange = await show({ type: "event", event: "issue.created", delayMinutes: 5 });
  await choose(host.querySelector("select")!, "issue.column_emptied");
  expect(onChange).toHaveBeenCalledWith({ type: "event", event: "issue.column_emptied", status: "todo", delayMinutes: 5, conditions: undefined });
});

it("lets the owner pick the column and explains the wait", async () => {
  const onChange = await show({ type: "event", event: "issue.column_emptied", status: "todo" });
  expect(host.textContent).toContain("emptiedColumn");
  expect(host.textContent).toContain("triggerColumnWaitingHelp");
  await choose(host.querySelectorAll("select")[1], "backlog");
  expect(onChange).toHaveBeenCalledWith({ type: "event", event: "issue.column_emptied", status: "backlog" });
});

it("names the column in the summary", async () => {
  await act(() => root.render(<RoutineTriggerSummary trigger={{ type: "event", event: "issue.column_emptied", status: "todo" }} />));
  expect(host.textContent).toBe("triggerWithTarget(event_issue_column_emptied, status:todo)");
});
