// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { PublicRuntimeConfig } from "@/lib/public-runtime-config";
import { RuntimeConfigProvider } from "@/lib/runtime-config-provider";
import en from "@/messages/en.json";

import { SignupLegalNotice } from "./auth-chrome";

let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div"); document.body.appendChild(container); root = createRoot(container);
});
afterEach(async () => { await act(() => root.unmount()); container.remove(); vi.unstubAllGlobals(); });

async function render(edition: "cloud" | "self-hosted") {
  // Only the field the notice reads.
  const config = { edition } as unknown as PublicRuntimeConfig;
  await act(() => root.render(
    <RuntimeConfigProvider config={config}>
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <SignupLegalNotice external={false} />
      </NextIntlClientProvider>
    </RuntimeConfigProvider>,
  ));
}

it("asks a minddy Cloud sign-up to accept minddy's terms and privacy policy", async () => {
  await render("cloud");
  const links = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));
  expect(links).toEqual(["/terms", "/privacy"]);
});

it("never makes a self-hosted sign-up accept minddy's terms (MIN-1158)", async () => {
  await render("self-hosted");
  expect(container.textContent).toBe("");
});
