// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import en from "@/messages/en.json";
import { buildOptimisticPage } from "@/lib/optimistic-page";

vi.mock("@/lib/use-members-query", () => ({ useMembersQuery: () => ({ members: [] }) }));
vi.mock("@/lib/use-ai-availability", () => ({ useAiRoleAvailable: () => false }));
vi.mock("@/lib/time-zone-cookie", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/time-zone-cookie")>()),
  currentTimeZone: () => "Europe/Paris",
}));

import { DatabaseImportDialog } from "./database-import-dialog";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
window.matchMedia ??= ((query: string) => ({
  matches: false, media: query, addEventListener() {}, removeEventListener() {},
})) as never;
Element.prototype.scrollIntoView ??= () => {};
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as never;

let root: Root;
const send = vi.fn();
const onImported = vi.fn();
beforeEach(() => {
  vi.stubGlobal("fetch", send);
  send.mockReset().mockResolvedValue(Response.json({ count: 3 }));
  onImported.mockReset();
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

async function open(csv: string) {
  root = createRoot(document.body.appendChild(document.createElement("div")));
  const database = buildOptimisticPage("project", { id: "page", title: "Statement", database_schema: [] }, []);
  await act(async () =>
    root.render(
      createElement(NextIntlClientProvider, { locale: "en", messages: en, timeZone: "Europe/Paris" } as never,
        createElement(QueryClientProvider, { client: new QueryClient() },
          createElement(TooltipProvider, null,
            createElement(DatabaseImportDialog, { projectId: "project", database, onClose: () => {}, onImported })))),
    ),
  );
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  const bytes = new TextEncoder().encode(csv);
  const file = new File([bytes], "statement.csv", { type: "text/csv" });
  // jsdom's File has no arrayBuffer.
  Object.defineProperty(file, "arrayBuffer", { value: async () => bytes.slice().buffer });
  Object.defineProperty(input, "files", { value: [file] });
  await act(async () => {
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve));
  });
}
const button = (text: string) =>
  [...document.querySelectorAll("button")].find((item) => item.textContent?.includes(text))!;

it("names an unreadable amount, still imports, and sends the browser's zone (MIN-1374)", async () => {
  // Detection keeps the column as text; the person types it as a number.
  await open("Name,Start,Amount\nFirst,2026-01-15 21:52:08,12\nSecond,2026-01-16 08:05:00,free");
  expect(document.querySelector('[aria-label="Type of Start"]')?.textContent).toBe("Date");
  expect(document.body.textContent).not.toContain("will stay empty");
  await act(async () => document.querySelector<HTMLElement>('[aria-label="Type of Amount"]')!.click());
  const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')]
    .find((item) => item.textContent?.trim() === "Number")!;
  await act(async () => option.click());

  expect(document.body.textContent).toContain("1 value does not fit the type of its column.");
  expect(document.body.textContent).toContain("Row 3, Amount: free");

  await act(async () => button("Continue").click());
  expect(document.body.textContent).toContain("1 value does not fit the type of its column.");
  await act(async () => button("Import database").click());
  await vi.waitFor(() => expect(onImported).toHaveBeenCalled());
  const options = JSON.parse(String((send.mock.calls[0][1].body as FormData).get("options")));
  expect(options).toMatchObject({ timeZone: "Europe/Paris", emptyUnreadable: true });
});
