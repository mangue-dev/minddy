// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { WHATS_NEW_DISMISSED_META_KEY } from "@/lib/whats-new-announcement";

/** The band of the latest release on Home (MIN-1354): closing it, or opening the changelog, is for good. */

const auth = vi.hoisted(() => ({
  user: { id: "u1", user_metadata: {} as Record<string, unknown> },
  updateUserMetadata: vi.fn(async () => {}),
}));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => auth }));
vi.mock("@/lib/use-analytics", () => ({ useAnalytics: () => ({ track: vi.fn() }) }));
vi.mock("next/dynamic", () => ({
  default: () => ({ open }: { open: boolean }) => <div data-dialog={String(open)} />,
}));
vi.mock("@/components/changelog/figures", () => ({
  ChangelogFigure: () => <i />,
  hasChangelogFigure: () => true,
}));
vi.mock("@/components/ui/app-tooltip", () => {
  const Bare = ({ children }: { children: React.ReactNode }) => children;
  return { AppTooltip: Bare, SelfLabelTooltip: Bare };
});

import { WhatsNewBand, useWhatsNew } from "./whats-new-band";

let host: HTMLDivElement;
let root: Root;
let publishedAt: string;
const answered = vi.fn();

const band = () => host.querySelector("[data-testid=home-whats-new]");
const button = (name: string) => [...host.querySelectorAll("button")]
  .find((element) => (element.getAttribute("aria-label") ?? element.textContent) === name)!;

function Home() {
  return <WhatsNewBand state={useWhatsNew()} />;
}

async function show() {
  answered.mockClear();
  act(() => {
    root.render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <QueryClientProvider client={new QueryClient()}><Home /></QueryClientProvider>
      </NextIntlClientProvider>,
    );
  });
  await act(async () => {
    await vi.waitFor(() => expect(answered).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  auth.user.user_metadata = {};
  auth.updateUserMetadata.mockClear();
  publishedAt = new Date(Date.now() - 86_400_000).toISOString();
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => { answered(); return ({
    releases: [{
      version: "0.60.2", publishedAt, title: "Side chats", summary: "", changes: [],
      features: [{ id: "f", illustration: { kind: "code", name: "side-chat" }, title: "", summary: "", details: [] }],
    }],
  }); } })));
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("WhatsNewBand", () => {
  it("closes for this version on the whole account with its cross", async () => {
    await show();
    expect(band()?.textContent).toContain("Side chats");
    act(() => button(messages.Home.whatsNewDismiss).click());
    expect(band()).toBeNull();
    expect(auth.updateUserMetadata).toHaveBeenCalledExactlyOnceWith({ [WHATS_NEW_DISMISSED_META_KEY]: "0.60.2" });
    expect(host.querySelector("[data-dialog=true]")).toBeNull();
  });

  it("opens the changelog, which closes it the same way", async () => {
    await show();
    act(() => button(messages.Home.whatsNewOpen).click());
    expect(host.querySelector("[data-dialog=true]")).not.toBeNull();
    expect(band()).toBeNull();
    expect(auth.updateUserMetadata).toHaveBeenCalledExactlyOnceWith({ [WHATS_NEW_DISMISSED_META_KEY]: "0.60.2" });
  });

  it("does not come back once closed", async () => {
    auth.user.user_metadata = { [WHATS_NEW_DISMISSED_META_KEY]: "0.60.2" };
    await show();
    expect(band()).toBeNull();
  });

  it("leaves a week after the release", async () => {
    publishedAt = new Date(Date.now() - 8 * 86_400_000).toISOString();
    await show();
    expect(band()).toBeNull();
  });
});
