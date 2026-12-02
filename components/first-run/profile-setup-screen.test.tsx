// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://www.minddy.app/home"}
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { ProfileSetupScreen } from "./profile-setup-screen";

const state = vi.hoisted(() => ({
  updateUserMetadata: vi.fn(async () => {}),
  track: vi.fn(),
  setPersonProperties: vi.fn(),
}));

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: { user_metadata: { full_name: "Ada" } }, updateUserMetadata: state.updateUserMetadata }),
}));
vi.mock("@/lib/use-analytics", () => ({
  useAnalytics: () => ({ track: state.track, setPersonProperties: state.setPersonProperties }),
}));
vi.mock("@/lib/use-my-avatar", () => ({
  useMyAvatarSource: () => null,
  useRegenerateAvatar: () => ({ isPending: false, mutate: vi.fn() }),
  useUploadAvatar: () => ({ isPending: false, mutate: vi.fn() }),
}));
vi.mock("@/components/user-avatar-picker", () => ({ UserAvatarPicker: () => null }));
vi.mock("@/components/first-run/first-run-layer", () => ({
  FirstRunLayer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/components/first-run/onboarding-screen", () => ({ OnboardingScreen: () => null }));

let container: HTMLDivElement;
let root: Root;

async function render(onDone?: () => void) {
  await act(async () => {
    root.render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <ProfileSetupScreen onDone={onDone} />
      </NextIntlClientProvider>,
    );
  });
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  vi.clearAllMocks();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("ProfileSetupScreen acquisition question", () => {
  it("asks how the user heard about minddy on the first pass on www.minddy.app", async () => {
    await render();
    expect(container.querySelector("label[for='profile-acquisition']")?.textContent).toBe(messages.Auth.acquisitionLabel);
  });

  it("does not ask again when the tour sends the user back to the profile", async () => {
    await render(vi.fn());
    expect(container.querySelector("#profile-acquisition")).toBeNull();
  });

  it("sends nothing when the question is left unanswered", async () => {
    await render();
    await act(async () => {
      container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(state.updateUserMetadata).toHaveBeenCalledOnce();
    expect(state.setPersonProperties).not.toHaveBeenCalled();
  });
});
