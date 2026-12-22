// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { instanceSetupQueryKey } from "@/lib/use-instance-setup";
import { TwoFactorStep } from "./two-factor-step";

/**
 * The administrator's two-factor step (MIN-1223), with the real enrollment
 * shared with Security: only the Auth SDK calls and the network are replaced.
 */

const auth = vi.hoisted(() => ({
  user: { id: "admin", email: "admin@example.test" },
  enrollTotp: vi.fn(),
  verifyTotp: vi.fn(),
  unenrollTotp: vi.fn(),
  refreshUser: vi.fn(),
  signOutOtherSessions: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => auth }));
vi.mock("@/lib/runtime-config-provider", () => ({ useOptionalRuntimeConfig: () => ({ edition: "self-hosted" }) }));
vi.mock("@/lib/desktop/local-reauth", () => ({ replayLocalSignIn: vi.fn(async () => false) }));
vi.mock("@/components/otp-input", () => ({
  OtpInput: ({ onComplete }: { onComplete: (code: string) => void }) => (
    <button type="button" onClick={() => onComplete("123456")}>type code</button>
  ),
}));

const CODES = ["AAAA-BBBB-CCCC", "DDDD-EEEE-FFFF"];
let container: HTMLDivElement;
let root: Root;
let client: QueryClient;
let activation: () => Response;
const onEnabled = vi.fn();
const onDone = vi.fn();

const button = (text: string) =>
  [...container.querySelectorAll("button")].find((element) => element.textContent?.trim() === text);
/** Query results reach the component on the next macrotask. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
async function click(element: Element | null | undefined) {
  await act(async () => {
    (element as HTMLElement).click();
    await settle();
  });
}
async function render() {
  await act(async () => root.render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <TwoFactorStep onEnabled={onEnabled} onDone={onDone} navigation={(enabled) => <button>{enabled ? "Continue" : "Later"}</button>} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  ));
}

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.clearAllMocks();
  auth.enrollTotp.mockResolvedValue({ factorId: "factor", qrCode: "", secret: "SECRET", uri: "" });
  for (const call of [auth.verifyTotp, auth.unenrollTotp, auth.refreshUser, auth.signOutOtherSessions]) call.mockResolvedValue(undefined);
  activation = () => Response.json({ recoveryCodes: CODES });
  let enabled = false;
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method !== "POST") return Response.json({ enabled, verifiedFactors: 0, unusedRecoveryCodes: 0 });
    const response = activation();
    enabled = response.ok;
    return response;
  }));
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(instanceSetupQueryKey("admin"), { step: "pending", needsTwoFactor: true });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await render();
  await act(settle);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe("TwoFactorStep", () => {
  it("turns it on in place, then holds the tour until the recovery codes are saved", async () => {
    expect(button("Later")).toBeDefined();
    await click(button("Turn on"));
    expect(container.textContent).toContain("SECRET");
    await click(button("type code"));

    expect(auth.verifyTotp).toHaveBeenCalledWith("factor", "123456");
    expect(onEnabled).toHaveBeenCalledOnce();
    expect(client.getQueryData(instanceSetupQueryKey("admin"))).toEqual({ step: "pending", needsTwoFactor: false });
    for (const code of CODES) expect(container.textContent).toContain(code);
    expect(button("Later")).toBeUndefined();
    expect(button("Continue")).toBeUndefined();

    expect(button("Done")!.disabled).toBe(true);
    await click(container.querySelector("[role=checkbox]"));
    await click(button("Done"));
    expect(onDone).toHaveBeenCalledOnce();
    expect(container.textContent).toContain(messages.AccountSecurity.enabledCardTitle);
    expect(button("Continue")).toBeDefined();
  });

  it("offers to sign out when the sign-in is too old, without leaving a factor behind", async () => {
    activation = () => Response.json({ error: "Sign out, then try again.", code: "reauth_required" }, { status: 403 });
    await click(button("Turn on"));
    await click(button("type code"));

    expect(onEnabled).not.toHaveBeenCalled();
    expect(auth.unenrollTotp).toHaveBeenCalledWith("factor");
    expect(container.querySelector("[role=alert]")?.textContent).toBe("Sign out, then try again.");
    await click(button("Sign out"));
    expect(auth.signOut).toHaveBeenCalledOnce();
  });

  it("keeps the code field after another refusal", async () => {
    activation = () => Response.json({ error: "Too many attempts." }, { status: 429 });
    await click(button("Turn on"));
    await click(button("type code"));
    expect(container.querySelector("[role=alert]")?.textContent).toBe("Too many attempts.");
    expect(button("type code")).toBeDefined();
    expect(auth.unenrollTotp).not.toHaveBeenCalled();
  });
});
