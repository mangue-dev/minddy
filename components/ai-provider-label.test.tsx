// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { ProviderOptionLabel } from "./ai-provider-label";

const h = vi.hoisted(() => ({ capabilities: {} as Record<string, { configured: boolean }> }));
vi.mock("@/lib/runtime-config-provider", () => ({
  useOptionalRuntimeConfig: () => ({ capabilities: h.capabilities }),
}));
vi.mock("@/components/minddy-logo", () => ({ MinddyLogo: () => null }));
vi.mock("@/components/model-logo", () => ({ ProviderLogo: () => null }));

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function label(capabilities: Record<string, { configured: boolean }>, id = "minddy") {
  h.capabilities = capabilities;
  await act(() => root.render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ProviderOptionLabel option={{ id: id as "minddy", label: id }} />
    </NextIntlClientProvider>,
  ));
  return host.textContent;
}

// MIN-860: only Minddy Cloud's included AI is ever called "minddy Cloud".
it("names the shared provider after the edition's shared AI", async () => {
  expect(await label({ managedAi: { configured: true } })).toBe(messages.Account.aiProviderMinddy);
  expect(await label({ managedAi: { configured: false }, instanceAi: { configured: true } }))
    .toBe(messages.Account.aiProviderInstance);
  expect(await label({ managedAi: { configured: false }, instanceAi: { configured: false } }))
    .toBe(messages.Account.aiProviderNone);
});

it("keeps a personal provider's own name", async () => {
  expect(await label({}, "anthropic")).toBe("anthropic");
});
