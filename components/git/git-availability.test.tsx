// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { DeploymentEdition } from "@/lib/env";
import type { PublicRuntimeConfig } from "@/lib/public-runtime-config";
import { RuntimeConfigProvider } from "@/lib/runtime-config-provider";
import { useDocumentationHref } from "@/lib/use-documentation-href";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";
import { GitRelayNote } from "./git-availability";

let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div"); document.body.appendChild(container); root = createRoot(container);
});
afterEach(async () => { await act(() => root.unmount()); container.remove(); vi.unstubAllGlobals(); });

function config(edition: DeploymentEdition) {
  // Only the fields these links read; the rest of the configuration is not involved.
  return { edition, appUrl: "https://minddy.example.com" } as PublicRuntimeConfig;
}

/** The help menu and the palette's Documentation command both open this link. */
function DocumentationHome() {
  return <a data-home href={useDocumentationHref()}>home</a>;
}

async function render(edition: DeploymentEdition, locale: "en" | "fr") {
  await act(() => root.render(
    <RuntimeConfigProvider config={config(edition)}>
      <NextIntlClientProvider locale={locale} messages={locale === "fr" ? fr : en} timeZone="UTC">
        <DocumentationHome />
        <GitRelayNote />
      </NextIntlClientProvider>
    </RuntimeConfigProvider>,
  ));
}
const home = () => container.querySelector("[data-home]")!.getAttribute("href");
const relayLink = () => container.querySelector("p a")!;

it.each([
  ["en", "https://www.minddy.app/docs", "https://www.minddy.app/docs/instance-configuration#git-and-code"],
  ["fr", "https://www.minddy.app/fr/documentation", "https://www.minddy.app/fr/documentation/instance-configuration#git-and-code"],
] as const)("opens the official manual in %s from a self-hosted instance", async (locale, homeHref, relayHref) => {
  await render("self-hosted", locale);
  expect(home()).toBe(homeHref);
  expect(relayLink().getAttribute("href")).toBe(relayHref);
  expect(relayLink().getAttribute("target")).toBe("_blank");
  expect(relayLink().getAttribute("rel")).toBe("noopener noreferrer");
});

it("keeps the manual next to the app on minddy Cloud", async () => {
  await render("cloud", "fr");
  expect(home()).toBe("/fr/documentation");
  expect(relayLink().getAttribute("href")).toBe("/fr/documentation/instance-configuration#git-and-code");
});
