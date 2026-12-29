// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { AccountAccess } from "@/lib/account-access";
import { AccountAccessRow } from "./account-access-row";

/** Settings → Security: cutting what signing out other devices leaves connected (MIN-1282). */

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/components/settings/settings-ui", () => ({
  SettingsRow: ({ label, hint, control }: Record<"label" | "hint" | "control", React.ReactNode>) =>
    <article>{label}{hint}{control}</article>,
}));

const copy = messages.AccountSecurity;
const action = messages.Auth.resetAccessConfirm;
/** What the server holds; null when it cannot count. */
let access: AccountAccess | null;
let deleteStatus: number;
const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
  if (init?.method !== "DELETE") return access ? Response.json({ access }) : new Response(null, { status: 500 });
  if (deleteStatus === 200) access = { computers: 0, apps: 0, apiKeys: 0 };
  return new Response("{}", { status: deleteStatus });
});
const deletes = () => fetchMock.mock.calls.filter(([, init]) => init?.method === "DELETE");

let host: HTMLDivElement;
let root: Root;
const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
const dialog = () => document.querySelector('[role="alertdialog"]');
const button = (name: string, scope: ParentNode = host) =>
  Array.from(scope.querySelectorAll("button")).find((b) => b.textContent === name)!;
const click = async (target: HTMLElement) => {
  await act(async () => target.click());
  await settle();
};

async function render(connected: AccountAccess | null) {
  access = connected;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => root.render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={messages}><AccountAccessRow /></NextIntlClientProvider>
    </QueryClientProvider>,
  ));
  await settle();
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", fetchMock);
  deleteStatus = 200;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it("says what is connected, cuts it once confirmed, then has nothing left to cut", async () => {
  await render({ computers: 2, apps: 1, apiKeys: 0 });
  expect(host.textContent).toContain("2 computers and 1 connected app");

  await click(button(action));
  expect(deletes()).toHaveLength(0);
  expect(dialog()?.textContent).toContain("2 computers and 1 connected app");

  await click(button(action, dialog()!));
  expect(deletes()).toHaveLength(1);
  expect(dialog()).toBeNull();
  expect(host.textContent).toContain(copy.accessNone);
  expect(button(action).disabled).toBe(true);
});

it("cuts nothing when cancelled", async () => {
  await render({ computers: 0, apps: 0, apiKeys: 1 });
  await click(button(action));
  await click(button(messages.Common.cancel, dialog()!));
  expect(dialog()).toBeNull();
  expect(deletes()).toHaveLength(0);
});

it("stays available when the server cannot count", async () => {
  await render(null);
  expect(host.textContent).toContain(copy.accessHint);
  await click(button(action));
  expect(dialog()?.textContent).toContain(copy.accessConfirmBodyUncounted);
});

it("keeps the confirmation open after a failure", async () => {
  await render({ computers: 1, apps: 0, apiKeys: 0 });
  deleteStatus = 500;
  await click(button(action));
  await click(button(action, dialog()!));
  expect(toast.error).toHaveBeenCalledWith(messages.Auth.resetAccessFailed);
  expect(dialog()).not.toBeNull();
});
