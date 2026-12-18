// @vitest-environment jsdom
import { act, forwardRef, useImperativeHandle, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import HomePage from "@/app/(app)/home/page";

// Home is Numo's conversation; without AI it lists what minddy knows without
// a model (MIN-1168). The shell decides which of the two it shows, so this
// stand-in does the same from the availability the page reads.
const state = vi.hoisted(() => ({
  available: true,
  withoutAiLoading: vi.fn((_enabled: boolean) => false),
  openConversation: vi.fn((_id: string, _projectId: string | null) => undefined),
  fetchConversations: vi.fn(async (_limit: number) => ({ conversations: [] as unknown[], hasMore: false })),
  // In the desktop app, Code mode is offered beside Numo's chat.
  canStartCode: false,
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
  AssistantShell: forwardRef<unknown, { intro: ReactNode; unavailableFallback: ReactNode }>(
    function AssistantShell({ intro, unavailableFallback }, ref) {
      useImperativeHandle(ref, () => ({ openConversation: state.openConversation, newConversation: () => undefined }));
      return state.available ? <div data-testid="conversation">{intro}</div> : unavailableFallback;
    },
  ),
  AssistantModeTabs: ({ onCodeActiveChange }: { onCodeActiveChange: (active: boolean) => void }) => (
    <button type="button" onClick={() => onCodeActiveChange(true)}>Code tab</button>
  ),
}));
vi.mock("@/components/code-agent/code-sessions-pane", () => ({
  default: () => <div data-testid="code-pane" />,
  CodeSessionList: ({ query }: { query: string }) => <div data-testid="code-history" data-query={query} />,
}));
vi.mock("@/lib/assistant-api", () => ({
  fetchConversations: state.fetchConversations,
  deleteConversation: async () => true,
  updateConversation: async () => true,
}));
// No project to code in unless a test says otherwise: no Code mode to offer.
vi.mock("@/lib/use-my-code-sessions", () => ({
  useMyCodeSessions: () => ({
    canStart: state.canStartCode,
    visible: state.canStartCode,
    listed: state.canStartCode,
    view: { kind: "new" },
    setView: () => undefined,
  }),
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
  state.openConversation.mockClear();
  state.fetchConversations.mockClear();
  state.canStartCode = false;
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
        <TooltipProvider>
          <HomePage />
        </TooltipProvider>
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

describe("Home and the conversation history", () => {
  const historyButton = () =>
    container.querySelector<HTMLButtonElement>(`button[aria-label="${messages.Assistant.conversations}"]`);

  it("lists Home's conversations with the others and opens the picked one in Home's conversation", async () => {
    const now = new Date().toISOString();
    state.fetchConversations.mockResolvedValueOnce({
      conversations: [{
        id: "c-home", legacy_id: "l-home", source: "assistant", user_id: "u1", project_id: null,
        title: "Started on Home", status: "idle", error_message: null, archived_at: null, pinned_at: null,
        last_read_at: now, created_at: now, updated_at: now, project: null, last_answer_at: now, last_activity_at: now,
      }],
      hasMore: false,
    });
    await render();
    const button = historyButton();
    expect(button).not.toBeNull();
    await act(async () => button!.click());
    expect(state.fetchConversations).toHaveBeenCalled();
    const row = [...document.querySelectorAll<HTMLButtonElement>("button[data-sidebar-filter-result]")]
      .find((candidate) => candidate.textContent?.includes("Started on Home"));
    expect(row).toBeDefined();
    await act(async () => row!.click());
    expect(state.openConversation).toHaveBeenCalledWith("c-home", null);
  });

  it("lists the code conversations in Code mode, in place of Numo's", async () => {
    state.canStartCode = true;
    await render();
    const codeTab = [...container.querySelectorAll("button")].find((button) => button.textContent === "Code tab");
    await act(async () => codeTab!.click());
    const button = historyButton();
    expect(button).not.toBeNull();
    expect(button!.disabled).toBe(false);
    await act(async () => button!.click());
    // The lazy list resolves its chunk after the click.
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    expect(document.querySelector('[data-testid="code-history"]')).not.toBeNull();
    expect(state.fetchConversations).not.toHaveBeenCalled();
  });

  it("offers no history without AI: there is no conversation to list", async () => {
    state.available = false;
    await render();
    expect(historyButton()).toBeNull();
  });
});
