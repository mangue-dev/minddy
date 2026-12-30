// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDesktopNotifications } from "./use-desktop-notifications";
import type { DesktopBridge } from "./desktop/bridge";
import { INBOX_SEEN_EVENT } from "./push/dismiss";
import type { MyNotification } from "./types";

const state = vi.hoisted(() => ({
  userId: "first-user" as string | null,
  initialized: false,
  rows: [] as MyNotification[],
  deviceId: null as string | null,
}));
const shell = vi.hoisted(() => ({
  showLocalNotification: vi.fn(),
  dismissLocalNotification: vi.fn(),
  setBadgeCount: vi.fn(),
}));

vi.mock("./auth-context", () => ({
  useAuth: () => ({ user: state.userId ? { id: state.userId } : null }),
}));
vi.mock("./use-notifications", () => ({
  useNotifications: () => ({
    notifications: state.rows,
    unreadCount: state.rows.filter((row) => !row.read_at).length,
    initialized: state.initialized,
  }),
}));
vi.mock("./push/presence", () => ({ useNotificationDeviceId: () => state.deviceId }));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

function notification(id: string): MyNotification {
  return {
    id,
    type: "comment",
    read_at: null,
    created_at: "2026-10-12T09:00:00Z",
    issue_status: null,
    objective_id: null,
    objective_name: null,
    feedback_post_id: null,
    feedback_title: null,
    routine_id: null,
    routine_title: null,
    pull_request_id: null,
    pull_request_number: null,
    pull_request_title: null,
    pull_request_provider: null,
    page_id: null,
    page_title: null,
    block_id: null,
    project_id: "project-id",
    actor_name: null,
    actor_avatar_seed: null,
    from_numo: false,
    via_mcp: false,
    api_key_agent: null,
    api_key_name: null,
    via_smart_assign: false,
    via_automation: false,
    comment_excerpt: null,
    banner_device_id: "this-mac",
    numo_note_title: null,
    numo_note_body: null,
    issue_count: null,
    project_name: null,
    issue_id: "issue-id",
    issue_title: "A ticket",
    project_key: "MIN",
    issue_number: 682,
  };
}

function Host() {
  useDesktopNotifications();
  return null;
}

let root: Root;
const render = () => act(() => root.render(createElement(Host)));

beforeEach(() => {
  vi.clearAllMocks();
  state.userId = "first-user";
  state.initialized = false;
  state.rows = [];
  state.deviceId = "this-mac";
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean })
    .IS_REACT_ACT_ENVIRONMENT = true;
  window.minddy = {
    ...shell,
    notificationCapabilities: {
      localNativeBanners: true,
      backgroundTransport: null,
      badge: "dock",
    },
  } as unknown as DesktopBridge;
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(() => root.unmount());
  delete window.minddy;
});

describe("desktop notification lifecycle", () => {
  it("shows only the notifications the server left to this device", async () => {
    state.initialized = true;
    await render();
    state.rows = [
      { ...notification("pushed"), banner_device_id: null },
      { ...notification("elsewhere"), banner_device_id: "office-pc" },
      notification("here"),
    ];
    await render();
    expect(shell.showLocalNotification).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "here" }));
  });

  it("keeps what arrives before this device has its id, and dismisses read banners without it", async () => {
    state.initialized = true;
    state.rows = [notification("historical")];
    state.deviceId = null;
    await render();
    state.rows = [notification("early"), ...state.rows];
    await render();
    expect(shell.showLocalNotification).not.toHaveBeenCalled();
    state.deviceId = "this-mac";
    await render();
    expect(shell.showLocalNotification).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "early" }));

    state.deviceId = null;
    state.rows = [{ ...notification("early"), read_at: "2026-10-12T10:00:00Z" }];
    await render();
    expect(shell.dismissLocalNotification).toHaveBeenCalledExactlyOnceWith("early");
  });

  it("waits for the initial inbox snapshot before relaying fresh notifications", async () => {
    await render();
    // A failed first request still has no data and must not seed an empty inbox.
    await render();
    state.initialized = true;
    state.rows = [notification("old")];
    await render();
    expect(shell.showLocalNotification).not.toHaveBeenCalled();

    state.rows = [notification("new"), ...state.rows];
    await render();
    expect(shell.showLocalNotification).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: "new" }),
    );
  });

  it("treats a successful empty inbox as an initial snapshot", async () => {
    state.initialized = true;
    await render();
    state.rows = [notification("new")];
    await render();
    expect(shell.showLocalNotification).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: "new" }),
    );
  });

  it("takes its banners down once the inbox is on screen, and does not show them again (MIN-1424)", async () => {
    state.initialized = true;
    await render();
    state.rows = [notification("new")];
    await render();
    act(() => void window.dispatchEvent(new Event(INBOX_SEEN_EVENT)));
    expect(shell.dismissLocalNotification).toHaveBeenCalledExactlyOnceWith("new");

    state.rows = [...state.rows];
    await render();
    expect(shell.showLocalNotification).toHaveBeenCalledTimes(1);
    expect(shell.setBadgeCount).toHaveBeenLastCalledWith(1);
  });

  it("keeps a banner newer than an inbox opened on another device (MIN-1424)", async () => {
    state.initialized = true;
    await render();
    const row = notification("new");
    state.rows = [row];
    await render();
    const seenAt = (detail: number) => act(() => void window.dispatchEvent(new CustomEvent(INBOX_SEEN_EVENT, { detail })));
    seenAt(Date.parse(row.created_at) - 1);
    expect(shell.dismissLocalNotification).not.toHaveBeenCalled();
    seenAt(Date.parse(row.created_at));
    expect(shell.dismissLocalNotification).toHaveBeenCalledExactlyOnceWith("new");
  });

  it("dismisses unread native banners and clears the badge when signing out", async () => {
    state.initialized = true;
    await render();
    state.rows = [notification("new")];
    await render();
    state.userId = null;
    await render();
    expect(shell.dismissLocalNotification).toHaveBeenCalledExactlyOnceWith("new");
    expect(shell.setBadgeCount).toHaveBeenLastCalledWith(0);
  });

  it("silently seeds the next account and dismisses banners read elsewhere", async () => {
    state.initialized = true;
    await render();
    state.rows = [notification("new")];
    await render();
    state.rows = [{ ...notification("new"), read_at: "2026-10-12T10:00:00Z" }];
    await render();
    expect(shell.dismissLocalNotification).toHaveBeenCalledExactlyOnceWith("new");

    state.userId = "second-user";
    state.rows = [notification("second-account-old")];
    await render();
    expect(shell.showLocalNotification).toHaveBeenCalledTimes(1);
  });
});
