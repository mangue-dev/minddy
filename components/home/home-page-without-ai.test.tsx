// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import HomePage from "@/app/(app)/home/page";

// Home is Numo's conversation; without AI it lists what minddy knows without
// a model (MIN-1168). The shell decides which of the two it shows, so this
// stand-in does the same from the availability the page reads.
const state = vi.hoisted(() => ({
  available: true,
  withoutAiLoading: vi.fn((_enabled: boolean) => false),
}));

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: { id: "u1", email: null, user_metadata: { display_name: "Ada" } } }),
}));
vi.mock("@/lib/assistant-panel-context", () => ({
  useAssistantPanel: () => ({ isOpen: false }),
  useSuppressAssistantFab: () => undefined,
}));
vi.mock("@/lib/assistant-chat-context", () => ({
  AssistantChatProvider: ({ children }: { children: ReactNode }) => children,
  useAssistantChatContext: () => ({ state: { conversationId: null, messages: [] }, isBusy: false }),
}));
vi.mock("@/lib/assistant-composer-context", () => ({
  AssistantComposerProvider: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/lib/use-ai-surface-availability", () => ({
  useAiSurfaceAvailability: () => ({ loading: false, available: state.available }),
}));
vi.mock("@/lib/use-home-brief-query", () => ({ useHomeBriefQuery: () => ({ brief: null, loading: false }) }));
vi.mock("@/lib/use-invitations-query", () => ({ useMyInvitations: () => ({ loading: false }) }));
vi.mock("@/lib/mention-resolution", () => ({ mentionsSettled: () => Promise.resolve() }));
vi.mock("@/lib/media-settled", () => ({ mediaSettled: () => Promise.resolve() }));
vi.mock("@/lib/mobile/launch-cover", () => ({ markPageContentShown: () => undefined }));
vi.mock("@/components/app-content-header", () => ({
  AppContentHeader: ({ children }: { children: ReactNode }) => <header>{children}</header>,
}));
vi.mock("@/components/assistant/assistant-shell", () => ({
  AssistantShell: ({ intro, unavailableFallback }: { intro: ReactNode; unavailableFallback: ReactNode }) =>
    state.available ? <div data-testid="conversation">{intro}</div> : unavailableFallback,
  AssistantModeTabs: () => null,
}));
// Outside the desktop app: no Code mode to offer.
vi.mock("@/lib/use-my-code-sessions", () => ({
  useMyCodeSessions: () => ({ canStart: false, view: { kind: "new" }, setView: () => undefined }),
}));
vi.mock("@/components/home/home-code-session-link", () => ({ HomeCodeSessionLink: () => null }));
vi.mock("@/components/home/home-numo-brief", () => ({ HomeNumoBrief: () => null }));
vi.mock("@/components/assistant/numo-intro", () => ({ NumoIntro: () => <p data-testid="numo-intro" /> }));
vi.mock("@/components/home/home-invitations", () => ({ HomeInvitations: () => null }));
vi.mock("@/components/home/home-ai-setup-notice", () => ({ HomeAiSetupNotice: () => <p data-testid="ai-setup" /> }));
vi.mock("@/components/home/desktop-install-banner", () => ({ DesktopInstallBanner: () => null }));
vi.mock("@/components/home/mobile-install-hint", () => ({ MobileInstallHint: () => null }));
vi.mock("@/components/home/home-without-ai", () => ({
  HomeWithoutAi: () => <div data-testid="home-without-ai" />,
  useHomeWithoutAiLoading: state.withoutAiLoading,
}));

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  state.available = true;
  state.withoutAiLoading.mockClear();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

const render = () =>
  act(() =>
    root.render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <HomePage />
      </NextIntlClientProvider>,
    ),
  );
const find = (id: string) => container.querySelector(`[data-testid="${id}"]`);

describe("Home page and AI", () => {
  it("stays Numo's conversation with AI, and reads nothing for the view without AI", async () => {
    await render();
    expect(find("conversation")).not.toBeNull();
    expect(find("numo-intro")).not.toBeNull();
    expect(find("home-without-ai")).toBeNull();
    expect(state.withoutAiLoading).toHaveBeenCalled();
    expect(state.withoutAiLoading.mock.calls.every(([enabled]) => enabled === false)).toBe(true);
  });

  it("lists what minddy knows under the greeting without AI, then the line to add a key", async () => {
    state.available = false;
    await render();
    expect(find("conversation")).toBeNull();
    const view = find("home-without-ai");
    const notice = find("ai-setup");
    expect(view).not.toBeNull();
    expect(notice).not.toBeNull();
    expect(view!.compareDocumentPosition(notice!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(state.withoutAiLoading).toHaveBeenLastCalledWith(true);
  });
});
