// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { ResetPasswordForm } from "./reset-password-form";

/** The offer to disconnect what a password change leaves connected (MIN-1282). */

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  auth: { user: { id: "user-1" }, loading: false, needsMfaChallenge: async () => false, refreshUser: async () => {} },
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error } }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/use-analytics", () => ({ useAnalytics: () => ({ track: () => {} }) }));
vi.mock("@/components/auth/mfa-challenge", () => ({ MfaChallenge: () => null }));
vi.mock("@/components/auth/auth-chrome", () => ({
  AUTH_SUBMIT_CLASS: "",
  AuthColumn: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AuthFormSkeleton: () => null,
  Field: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PasswordRules: () => null,
  useInDesktopApp: () => false,
}));

const copy = messages.Auth;
const fetchMock = vi.fn<typeof fetch>();
let host: HTMLDivElement;
let root: Root;

const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
const dialog = () => document.querySelector('[role="alertdialog"]');
const press = async (label: string) => {
  const button = Array.from(dialog()!.querySelectorAll("button")).find((b) => b.textContent === label)!;
  await act(async () => button.click());
  await settle();
};

/** Changes the password; the server answers with `access`. */
async function reset(access: unknown) {
  fetchMock.mockResolvedValueOnce(Response.json({ ok: true, access }));
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={messages}><ResetPasswordForm /></NextIntlClientProvider>,
  ));
  await settle();
  await act(async () => {
    for (const id of ["password", "confirmPassword"]) {
      const input = host.querySelector<HTMLInputElement>(`#${id}`)!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "Stronger9Password");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  await act(async () => host.querySelector("form")!
    .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  await settle();
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  mocks.replace.mockReset();
  mocks.success.mockReset();
  mocks.error.mockReset();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("ResetPasswordForm", () => {
  it("goes straight to Home when nothing else is connected", async () => {
    await reset({ computers: 0, apps: 0, apiKeys: 0 });
    expect(dialog()).toBeNull();
    expect(mocks.success).toHaveBeenCalledWith(copy.resetDone);
    expect(mocks.replace).toHaveBeenCalledWith("/home");
  });

  it("names what is still connected and disconnects it only once confirmed", async () => {
    await reset({ computers: 1, apps: 3, apiKeys: 0 });
    expect(dialog()?.textContent).toContain("1 computer and 3 connected apps");
    expect(dialog()?.textContent).not.toContain("API key.");
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockResolvedValueOnce(Response.json({ ok: true }));
    await press(copy.resetAccessConfirm);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/account/access", { method: "DELETE" });
    expect(mocks.replace).toHaveBeenCalledWith("/home");
  });

  it("keeps everything connected when the person chooses so", async () => {
    await reset({ computers: 0, apps: 0, apiKeys: 2 });
    await press(copy.resetAccessKeep);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith("/home");
  });

  it("still offers it when the server could not count", async () => {
    await reset(null);
    expect(dialog()?.textContent).toContain(copy.resetAccessBodyUncounted);
  });

  it("stays open after a failure, to try again", async () => {
    await reset({ computers: 1, apps: 0, apiKeys: 0 });
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    await press(copy.resetAccessConfirm);
    expect(mocks.error).toHaveBeenCalledWith(copy.resetAccessFailed);
    expect(dialog()).not.toBeNull();
    expect(mocks.replace).not.toHaveBeenCalled();

    fetchMock.mockResolvedValueOnce(Response.json({ ok: true }));
    await press(copy.resetAccessConfirm);
    expect(mocks.replace).toHaveBeenCalledWith("/home");
  });
});
