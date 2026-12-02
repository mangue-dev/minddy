// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { DiscordSettings } from "@/lib/discord";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProjectDiscordSection } from "./project-discord-section";

const h = vi.hoisted(() => ({
  data: null as DiscordSettings | null,
  fetch: vi.fn(),
  invalidate: vi.fn(),
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: h.data, isPending: false }),
  useQueryClient: () => ({ invalidateQueries: h.invalidate }),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/projects/min-3f2a9c81/settings",
  useRouter: () => ({ replace: vi.fn() }),
}));
// The channel picker opens on pointer events jsdom does not dispatch.
vi.mock("@/components/search-select", () => ({ SearchSelect: () => null }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const linked: DiscordSettings = {
  configured: true,
  link: {
    reach: "ok",
    guildName: "Aurora",
    channelId: "333333333333333333",
    channels: [{ id: "333333333333333333", name: "general" }],
    events: ["issue.created", "issue.status_changed"],
    lastStatus: null,
    lastAt: null,
  },
};

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  h.fetch.mockReset().mockResolvedValue(new Response(JSON.stringify({ ok: true })));
  vi.stubGlobal("fetch", h.fetch);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function render(data: DiscordSettings) {
  h.data = data;
  await act(async () =>
    root.render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <TooltipProvider>
          <ProjectDiscordSection projectId="project-1" />
        </TooltipProvider>
      </NextIntlClientProvider>,
    ),
  );
}
const button = (label: string) =>
  [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (item) => item.textContent?.trim() === label,
  );

it("shows nothing on an instance without a Discord application", async () => {
  await render({ configured: false, link: null });
  expect(host.textContent).toBe("");
});

it("offers to connect a server when none is linked", async () => {
  await render({ configured: true, link: null });
  expect(button(messages.Settings.discordConnect)).toBeTruthy();
});

it("asks for confirmation before disconnecting the server", async () => {
  await render(linked);
  await act(async () => button(messages.Settings.discordDisconnect)!.click());
  expect(h.fetch).not.toHaveBeenCalled();
  expect(document.body.textContent).toContain(messages.Settings.discordDisconnectTitle);
});

it("sends the remaining events when one is turned off", async () => {
  await render(linked);
  await act(async () =>
    document.querySelector<HTMLButtonElement>("#discord-event-status")!.click(),
  );
  const [url, init] = h.fetch.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("/api/projects/project-1/discord");
  expect(init.method).toBe("PATCH");
  expect(JSON.parse(String(init.body))).toEqual({ events: ["issue.created"] });
});

it("hides the channel and event controls once the bot lost the server", async () => {
  await render({ configured: true, link: { ...linked.link!, reach: "gone", channels: [] } });
  expect(host.textContent).toContain(messages.Settings.discordGone);
  expect(document.querySelector("#discord-event-status")).toBeNull();
  expect(button(messages.Settings.discordConnect)).toBeTruthy();
});
