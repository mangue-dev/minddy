// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { PublicRuntimeConfig } from "@/lib/public-runtime-config";
import { RuntimeConfigProvider } from "@/lib/runtime-config-provider";
import en from "@/messages/en.json";

const admin = vi.hoisted(() => ({ value: false }));
vi.mock("@/lib/use-is-admin", () => ({ useIsAdmin: () => admin.value }));

import { CapabilityNotice } from "./capability-notice";

let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div"); document.body.appendChild(container); root = createRoot(container);
  admin.value = false;
});
afterEach(async () => { await act(() => root.unmount()); container.remove(); vi.unstubAllGlobals(); });

async function render(state: string, configured: boolean) {
  // Only the fields the notice reads; the rest of the configuration is not involved.
  const config = {
    edition: "self-hosted",
    appUrl: "https://minddy.example.com",
    capabilities: { transactionalEmail: { state, configured } },
  } as unknown as PublicRuntimeConfig;
  await act(() => root.render(
    <RuntimeConfigProvider config={config}>
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <CapabilityNotice capability="transactionalEmail" />
      </NextIntlClientProvider>
    </RuntimeConfigProvider>,
  ));
}

it("says nothing when the capability is available", async () => {
  await render("ready", true);
  expect(container.textContent).toBe("");
});

it("tells a member whom to ask, with no link and no variable name", async () => {
  await render("incomplete", false);
  expect(container.textContent).toBe(en.Capabilities.memberUnavailable);
  expect(container.querySelector("a")).toBeNull();
  expect(container.textContent).not.toContain("RESEND");
});

it("gives an administrator the way to the Instance tab and to the manual", async () => {
  admin.value = true;
  await render("disabled", false);
  expect(container.textContent).toContain(en.Capabilities.adminMissing);
  const links = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));
  expect(links).toEqual([
    "/admin?tab=instance&section=instance-health",
    "https://www.minddy.app/docs/instance-configuration#configure",
  ]);
});

it("tells an administrator when the setup is incomplete rather than off", async () => {
  admin.value = true;
  await render("incomplete", false);
  expect(container.textContent).toContain(en.Capabilities.adminMisconfigured);
});
