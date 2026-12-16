// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import type { PickerOption } from "@/components/search-select";

vi.mock("next-intl", () => ({
  useTranslations: (namespace: keyof typeof en) => (key: string) =>
    (en[namespace] as Record<string, string>)[key] ?? key,
}));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
// The picker is the shared one; this test reads what the cell hands it.
const picker = vi.hoisted(() => ({
  props: null as null | { options: PickerOption[]; values: string[]; onChange: (next: string[]) => void },
}));
vi.mock("@/components/search-select", () => ({
  SearchSelect: () => null,
  SearchMultiSelect: (props: { options: PickerOption[]; values: string[]; onChange: (next: string[]) => void;
    trigger: React.ReactNode }) => {
    picker.props = props;
    return props.trigger;
  },
}));
vi.mock("./database-page-pills", () => ({
  default: ({ ids }: { ids: string[] }) => <>{ids.map((id) => `pill:${id}`).join(" ")}</>,
}));
const armNow = vi.hoisted(() => vi.fn());
vi.mock("@/lib/use-mention-sources", () => ({
  useMentionSources: () => ({
    armNow,
    pages: [{ id: "roadmap", project_id: "here", title: "Roadmap", icon: null }],
    offeredAccountPages: [
      { id: "roadmap", project_id: "here", title: "Roadmap", icon: null },
      { id: "brief", project_id: "there", title: " ", icon: "📄" },
    ],
  }),
}));
vi.mock("@/lib/projects-context", () => ({
  useOptionalProjects: () => ({ projects: [{ id: "here", name: "Aurora" }, { id: "there", name: "Beacon" }] }),
}));

import { DatabasePagesCell } from "./database-pages-cell";

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  picker.props = null;
  armNow.mockReset();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function render(value: unknown, open: boolean) {
  const onChange = vi.fn<(next: string[] | null) => void>();
  const onOpenChange = vi.fn<(open: boolean) => void>();
  act(() => root.render(
    <DatabasePagesCell projectId="here" value={value} label="Related" className="cell" empty="Empty"
      open={open} onOpenChange={onOpenChange} onChange={onChange} />,
  ));
  return { onChange, onOpenChange };
}

it("shows its empty state and opens the picker from the cell", () => {
  const { onOpenChange } = render(null, false);
  expect(host.textContent).toBe("Empty");
  expect(picker.props).toBeNull();
  act(() => host.querySelector<HTMLButtonElement>("button[aria-label=Related]")!.click());
  expect(onOpenChange).toHaveBeenCalledWith(true);
});

it("lists each page once, this project's first, and keeps a linked page the lists miss", async () => {
  render(["gone"], true);
  await act(async () => {});
  expect(armNow).toHaveBeenCalled();
  expect(picker.props!.options.map((option) => [option.value, option.label, option.keywords])).toEqual([
    ["roadmap", "Roadmap", undefined],
    ["brief", en.Pages.untitled, ["Beacon"]],
    ["gone", "…", undefined],
  ]);
  expect(picker.props!.values).toEqual(["gone"]);
});

it("saves no value once every page is unchecked", () => {
  const { onChange } = render(["roadmap"], true);
  act(() => picker.props!.onChange([]));
  expect(onChange).toHaveBeenCalledWith(null);
  act(() => picker.props!.onChange(["roadmap", "brief"]));
  expect(onChange).toHaveBeenLastCalledWith(["roadmap", "brief"]);
});
