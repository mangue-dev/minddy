// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { CodeWorktreeMenu } from "./code-worktree-menu";

const h = vi.hoisted(() => ({
  bridge: null as null | { worktree: ReturnType<typeof vi.fn>; removeWorktree: ReturnType<typeof vi.fn> },
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock("@/lib/code-agent/use-code-desktop", () => ({ useCodeBridge: () => h.bridge }));
vi.mock("sonner", () => ({ toast: { success: h.success, error: h.error } }));
vi.mock("@/components/ui/dropdown-menu", () => {
  const Pass = ({ children }: { children: ReactNode }) => <div>{children}</div>;
  return {
    DropdownMenu: Pass, DropdownMenuTrigger: Pass, DropdownMenuContent: Pass, DropdownMenuLabel: Pass,
    DropdownMenuSeparator: () => null,
    DropdownMenuItem: ({ children, onSelect, disabled }: { children: ReactNode; onSelect: () => void; disabled?: boolean }) => (
      <button type="button" role="menuitem" disabled={disabled} onClick={onSelect}>{children}</button>
    ),
  };
});
vi.mock("@/components/ui/confirm-delete-dialog", () => ({
  ConfirmDeleteDialog: ({ open, title, description, onConfirm }: {
    open: boolean; title: ReactNode; description: ReactNode; onConfirm: () => void;
  }) => (open ? <div role="alertdialog"><p>{title}</p><p>{description}</p><button type="button" onClick={onConfirm}>confirm</button></div> : null),
}));

const SESSION = "aaaaaaaa-0000-4000-8000-000000000001";
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

async function render(busy = false) {
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
      <CodeWorktreeMenu sessionId={SESSION} busy={busy} />
    </NextIntlClientProvider>,
  ));
}

const item = () => host.querySelector<HTMLButtonElement>("[role=menuitem]");

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.bridge = {
    worktree: vi.fn(async () => ({ folderName: "min-42-login", branch: "min-42-login", removable: true })),
    removeWorktree: vi.fn(async () => ({ status: "removed" })),
  };
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it("removes a clean worktree at once", async () => {
  await render();
  expect(host.textContent).toContain("min-42-login");
  await act(async () => item()?.click());
  expect(h.bridge?.removeWorktree).toHaveBeenCalledWith(SESSION, false);
  expect(h.success).toHaveBeenCalledWith("Worktree removed");
});

it("asks before removing uncommitted changes, then forces it", async () => {
  h.bridge?.removeWorktree.mockResolvedValueOnce({ status: "dirty", changes: 3 });
  await render();
  await act(async () => item()?.click());
  const dialog = host.querySelector("[role=alertdialog]");
  expect(dialog?.textContent).toContain("Remove the worktree “min-42-login”?");
  expect(dialog?.textContent).toContain("Its 3 uncommitted changes will be lost.");
  await act(async () => dialog?.querySelector("button")?.click());
  expect(h.bridge?.removeWorktree).toHaveBeenLastCalledWith(SESSION, true);
  expect(host.querySelector("[role=alertdialog]")).toBeNull();
});

it("offers nothing for the repository's own folder, and nothing while a turn runs", async () => {
  await render();
  await render(true);
  expect(item()?.disabled).toBe(true);
  h.bridge?.worktree.mockResolvedValue({ folderName: "repo", branch: "main", removable: false });
  await render(false);
  expect(host.innerHTML).toBe("");
});
