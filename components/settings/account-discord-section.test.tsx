// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { DiscordAccountLink } from "@/lib/discord";
import { AccountDiscordSection } from "./account-discord-section";

const h = vi.hoisted(() => ({
  data: null as DiscordAccountLink | null,
  fetch: vi.fn(),
  invalidate: vi.fn(),
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: h.data }),
  useQueryClient: () => ({ invalidateQueries: h.invalidate }),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/settings",
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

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

async function render(data: DiscordAccountLink) {
  h.data = data;
  await act(async () =>
    root.render(
      <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
        <TooltipProvider>
          <AccountDiscordSection />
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
  await render({ configured: false, linked: false, linkedAt: null });
  expect(host.textContent).toBe("");
});

it("links through a full navigation, so the session and Discord both sign", async () => {
  await render({ configured: true, linked: false, linkedAt: null });
  const link = [...host.querySelectorAll("a")].find(
    (item) => item.textContent?.trim() === messages.Account.discordAccountLink,
  );
  expect(link?.getAttribute("href")).toBe("/api/discord/link");
});

it("asks for confirmation before unlinking, then unlinks", async () => {
  await render({ configured: true, linked: true, linkedAt: "2026-12-03T10:00:00Z" });
  await act(async () => button(messages.Account.discordAccountUnlink)!.click());
  expect(h.fetch).not.toHaveBeenCalled();
  expect(document.body.textContent).toContain(messages.Account.discordAccountUnlinkTitle);

  const confirm = [...document.querySelectorAll<HTMLButtonElement>("[role=alertdialog] button, [role=dialog] button")]
    .find((item) => item.textContent?.trim() === messages.Account.discordAccountUnlink);
  await act(async () => confirm!.click());
  const [url, init] = h.fetch.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("/api/account/discord");
  expect(init.method).toBe("DELETE");
});
