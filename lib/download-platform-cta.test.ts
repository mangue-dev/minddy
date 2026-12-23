// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DownloadHereButton, DownloadPlatforms, type DownloadPlatformsProps } from "@/components/marketing/download-platforms";
import { APP_STORE_URL, WINDOWS_STORE_DEEP_LINK } from "@/lib/desktop/install-prompt";
import messages from "@/messages/en.json";

const props: DownloadPlatformsProps = {
  copy: {
    computer: "Computer", computerBody: "In a window.", mobile: "Phone", mobileBody: "Anywhere.",
    download: "Download", inAppUpdates: "Updates from the app", storeUpdates: "Automatic updates",
    linuxPackages: "AppImage, .deb or .rpm", choosePackage: "Choose a package",
    iosTitle: "iPhone and iPad", iosRequirement: "iOS 16 or later", appStoreBadge: "Download on the App Store",
    androidBody: "Web app", androidSteps: "See the steps", androidInstall: "Install on Android",
  },
  mobileGuideHref: "/download/mobile-pwa",
  locale: "en",
};
const GUIDE = `${props.mobileGuideHref}#android-install`;

function setNavigatorProbe(input: { userAgentDataPlatform?: string; platform?: string; userAgent?: string; maxTouchPoints?: number }) {
  Object.defineProperties(window.navigator, {
    userAgentData: { configurable: true, value: input.userAgentDataPlatform ? { platform: input.userAgentDataPlatform } : undefined },
    platform: { configurable: true, value: input.platform ?? "" },
    userAgent: { configurable: true, value: input.userAgent ?? "" },
    maxTouchPoints: { configurable: true, value: input.maxTouchPoints ?? 0 },
  });
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  setNavigatorProbe({});
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function render(node: ReturnType<typeof createElement>) {
  await act(async () => root.render(createElement(NextIntlClientProvider, { locale: "en", messages, children: node })));
}

const link = (href: string) => container.querySelector(`a[href="${href}"]`);

describe("DownloadPlatforms", () => {
  function promptEvent() {
    const prompt = vi.fn().mockResolvedValue({ outcome: "accepted", platform: "web" });
    act(() => void window.dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt })));
    return prompt;
  }

  it("offers every platform whatever the visitor's device", async () => {
    setNavigatorProbe({ platform: "FreeBSD" });
    await render(createElement(DownloadPlatforms, props));
    expect([...container.querySelectorAll<HTMLElement>("[data-platform]")].map((row) => row.id)).toEqual(["macos", "windows", "linux", "ios", "android"]);
    for (const href of ["/api/desktop/download", "/api/desktop/download?arch=x64", WINDOWS_STORE_DEEP_LINK, APP_STORE_URL, GUIDE]) {
      expect(link(href), href).not.toBeNull();
    }
    expect(container.querySelector<HTMLImageElement>("#ios img")?.alt).toBe(props.copy.appStoreBadge);
  });

  it("lists each Linux package for both processors", async () => {
    await render(createElement(DownloadPlatforms, props));
    const trigger = container.querySelector("#linux button")!;
    act(() => void trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    for (const arch of ["x64", "arm64"]) {
      for (const format of ["AppImage", "deb", "rpm"]) {
        expect(document.querySelector(`a[href="/api/desktop/download?platform=linux&format=${format}&arch=${arch}"]`), `${format} ${arch}`).not.toBeNull();
      }
    }
  });

  it("opens Chrome's install prompt once on Android and keeps the guide", async () => {
    setNavigatorProbe({ userAgentDataPlatform: "Android", userAgent: "Mozilla/5.0 Android" });
    await render(createElement(DownloadPlatforms, props));
    const prompt = promptEvent();
    const button = container.querySelector<HTMLButtonElement>("#android button");
    expect(button?.textContent).toContain(props.copy.androidInstall);
    await act(async () => button?.click());
    expect(prompt).toHaveBeenCalledOnce();
    expect(container.querySelector("#android button")).toBeNull();
    expect(link(GUIDE)).not.toBeNull();
  });

  it("does not offer a desktop browser's prompt as an Android installation", async () => {
    setNavigatorProbe({ userAgentDataPlatform: "Windows" });
    await render(createElement(DownloadPlatforms, props));
    promptEvent();
    expect(container.querySelector("#android button")).toBeNull();
  });
});

describe("DownloadHereButton", () => {
  it.each([
    ["macOS", { userAgentDataPlatform: "macOS" }, "/api/desktop/download"],
    ["Windows", { userAgentDataPlatform: "Windows" }, WINDOWS_STORE_DEEP_LINK],
    ["Linux", { userAgentDataPlatform: "Linux" }, "#linux"],
    ["Android", { userAgentDataPlatform: "Android", userAgent: "Mozilla/5.0 Android" }, GUIDE],
    ["iPadOS, which calls itself a Mac", { platform: "MacIntel", userAgent: "Mozilla/5.0 Macintosh", maxTouchPoints: 5 }, APP_STORE_URL],
    ["an unknown system", { platform: "FreeBSD" }, "#macos"],
  ])("leads to the right download on %s", async (_name, probe, href) => {
    setNavigatorProbe(probe);
    await render(createElement(DownloadHereButton, { mobileGuideHref: props.mobileGuideHref }));
    expect(container.querySelector("a")?.getAttribute("href")).toBe(href);
  });
});
