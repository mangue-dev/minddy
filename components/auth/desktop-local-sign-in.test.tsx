// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { readLocalSignOut, rememberLocalSignOut } from "@/lib/desktop/local-sign-out";
import { DesktopLocalSignIn, LOCAL_SIGN_IN_TIMEOUT_MS } from "./desktop-local-sign-in";

const state = vi.hoisted(() => ({
  bridge: null as Record<string, unknown> | null,
  replace: vi.fn(),
  setSession: vi.fn(),
  getSession: vi.fn(),
  assurance: vi.fn(),
  origin: "http://localhost:3000",
}));
const router = { replace: (path: string) => state.replace(path) };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/desktop/bridge", () => ({ getDesktopBridge: () => state.bridge }));
vi.mock("@/lib/supabase", () => ({
  getSupabase: () => ({
    auth: {
      setSession: state.setSession,
      getSession: state.getSession,
      mfa: { getAuthenticatorAssuranceLevel: state.assurance },
    },
  }),
}));
// The column's keyboard and media hooks are not what these tests are about.
vi.mock("@/components/auth/auth-chrome", () => ({
  AuthColumn: ({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) => (
    <div>
      {children}
      {footer}
    </div>
  ),
}));
// jsdom serves every page from one origin; the component reads it to know
// whether it shows the app's own instance.
vi.mock("@/lib/desktop/local-account", () => ({
  get LOCAL_INSTANCE_ORIGIN() {
    return state.origin;
  },
}));

let container: HTMLDivElement;
let root: Root;
const onCover = vi.fn();

async function render() {
  await act(async () => {
    root.render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <DesktopLocalSignIn onCover={onCover} />
      </NextIntlClientProvider>,
    );
  });
}

function button(label: string): HTMLButtonElement {
  const found = [...container.querySelectorAll("button")].find((element) => element.textContent === label);
  if (!found) throw new Error(`No button "${label}" in: ${container.textContent}`);
  return found;
}

const SESSION = { access_token: "a", refresh_token: "r" };

beforeEach(() => {
  vi.clearAllMocks();
  window.sessionStorage.clear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  window.history.replaceState(null, "", "/login?redirect=%2Fprojects");
  // Not the app's own instance unless a test says so.
  state.origin = "http://localhost:6463";
  state.setSession.mockResolvedValue({ error: null });
  state.getSession.mockResolvedValue({ data: { session: { user: { app_metadata: {} } } } });
  state.assurance.mockResolvedValue({ data: { currentLevel: "aal1", nextLevel: "aal1" }, error: null });
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

/** The page shows the desktop app's own instance. */
function onLocalInstance() {
  state.origin = window.location.origin;
}

describe("DesktopLocalSignIn", () => {
  it("adopts the app's local session and goes on to the requested page", async () => {
    state.bridge = { localSession: vi.fn().mockResolvedValue(SESSION) };
    await render();
    expect(state.setSession).toHaveBeenCalledWith(SESSION);
    expect(state.replace).toHaveBeenCalledWith("/projects");
    expect(container.textContent).toContain(messages.Auth.localSignIn);
    expect(onCover).toHaveBeenLastCalledWith(true);
  });

  it("leaves the forms alone when the app manages no account here", async () => {
    state.bridge = { localSession: vi.fn().mockResolvedValue(null) };
    await render();
    expect(state.setSession).not.toHaveBeenCalled();
    expect(state.replace).not.toHaveBeenCalled();
    expect(container.textContent).toBe("");
  });

  it("does nothing in a browser", async () => {
    state.bridge = null;
    await render();
    expect(container.textContent).toBe("");
  });

  it("does nothing in an older desktop app", async () => {
    state.bridge = { version: "0.20.0" };
    await render();
    expect(container.textContent).toBe("");
  });

  it("falls back to the forms when the session is refused on another server", async () => {
    state.bridge = { localSession: vi.fn().mockResolvedValue(SESSION) };
    state.setSession.mockResolvedValue({ error: new Error("expired") });
    await render();
    expect(state.replace).not.toHaveBeenCalled();
    expect(container.textContent).toBe("");
  });

  describe("on the app's own instance (MIN-1163)", () => {
    beforeEach(onLocalInstance);

    it("after a sign-out, offers to sign in again instead of doing it", async () => {
      const localSession = vi.fn().mockResolvedValue(SESSION);
      const openServerPicker = vi.fn();
      state.bridge = { localSession, openServerPicker };
      rememberLocalSignOut({ name: "Ada Lovelace", avatar: "uploaded:/api/avatars/0b5c7a52-6c2e-4d8a-9f6e-2a1d3c4b5e6f?v=2" });
      await render();
      expect(localSession).not.toHaveBeenCalled();
      expect(container.textContent).toContain(messages.Auth.localSignedOutTitle);
      expect(container.querySelector("input")).toBeNull();
      expect(onCover).toHaveBeenLastCalledWith(true);
      // The account's avatar comes before its name, as decoration.
      const avatar = button("Sign in as Ada Lovelace").querySelector("img");
      expect(avatar?.getAttribute("src")).toBe("/api/avatars/0b5c7a52-6c2e-4d8a-9f6e-2a1d3c4b5e6f?v=2");
      expect(avatar?.getAttribute("alt")).toBe("");

      act(() => button(messages.Auth.localChangeServer).click());
      expect(openServerPicker).toHaveBeenCalledOnce();

      await act(async () => button("Sign in as Ada Lovelace").click());
      expect(localSession).toHaveBeenCalledOnce();
      expect(state.replace).toHaveBeenCalledWith("/projects");
      expect(readLocalSignOut()).toBeNull();
    });

    it("names no one when the account has no name", async () => {
      state.bridge = { localSession: vi.fn().mockResolvedValue(SESSION) };
      rememberLocalSignOut({ name: null, avatar: null });
      await render();
      // No avatar is known either: no empty disc in its place.
      expect(button(messages.Common.readSignInAgain).querySelector("img, span")).toBeNull();
    });

    it("never stops on a second-factor challenge the app already turned off", async () => {
      state.bridge = { localSession: vi.fn().mockResolvedValue(SESSION) };
      // The app turned the factor off before answering (MIN-1164).
      state.getSession.mockResolvedValue({ data: { session: { user: { app_metadata: { mfa_enabled: false } } } } });
      await render();
      expect(state.assurance).not.toHaveBeenCalled();
      expect(state.replace).toHaveBeenCalledWith("/projects");
    });

    it("uncovers the code prompt rather than wait for a page the proxy would refuse", async () => {
      state.bridge = { localSession: vi.fn().mockResolvedValue(SESSION) };
      state.getSession.mockResolvedValue({ data: { session: { user: { app_metadata: { mfa_enabled: true } } } } });
      state.assurance.mockResolvedValue({ data: { currentLevel: "aal1", nextLevel: "aal2" }, error: null });
      await render();
      expect(state.replace).not.toHaveBeenCalled();
      expect(container.textContent).toBe("");
      expect(onCover).toHaveBeenLastCalledWith(false);
    });

    it("says so when the app does not answer in time, and tries again", async () => {
      vi.useFakeTimers();
      const localSession = vi.fn(() => new Promise(() => {}));
      const openLocalLog = vi.fn();
      state.bridge = { localSession, openLocalLog };
      await render();
      expect(container.textContent).toContain(messages.Auth.localSignIn);

      await act(async () => vi.advanceTimersByTime(LOCAL_SIGN_IN_TIMEOUT_MS));
      expect(container.textContent).toContain(messages.Auth.localSignInFailedTitle);
      act(() => button(messages.DesktopWelcome.viewLog).click());
      expect(openLocalLog).toHaveBeenCalledOnce();

      localSession.mockImplementation(() => Promise.resolve(SESSION));
      await act(async () => button(messages.Common.retry).click());
      expect(localSession).toHaveBeenCalledTimes(2);
      expect(state.replace).toHaveBeenCalledWith("/projects");
    });

    it("says so when the app's page never comes", async () => {
      vi.useFakeTimers();
      state.bridge = { localSession: vi.fn().mockResolvedValue(SESSION) };
      await render();
      expect(state.replace).toHaveBeenCalledWith("/projects");
      // The proxy sent the page back here: the path did not change.
      await act(async () => vi.advanceTimersByTime(LOCAL_SIGN_IN_TIMEOUT_MS));
      expect(container.textContent).toContain(messages.Auth.localSignInFailedTitle);
    });

    it("shows a refused session as a failure, not as forms that lead nowhere", async () => {
      state.bridge = { localSession: vi.fn().mockResolvedValue(SESSION) };
      state.setSession.mockResolvedValue({ error: new Error("expired") });
      await render();
      expect(container.textContent).toContain(messages.Auth.localSignInFailedTitle);
      // An older app cannot show the log: no button for it.
      expect(container.textContent).not.toContain(messages.DesktopWelcome.viewLog);
    });
  });
});
