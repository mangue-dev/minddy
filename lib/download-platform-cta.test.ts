// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DownloadPlatformCards,
  type DownloadPlatformCardsProps,
} from "@/components/marketing/download-platform-cards";
import {
  MobilePwaInstallGuide,
  type MobileInstallGuideCopy,
} from "@/components/marketing/mobile-pwa-install-guide";
import type { Locale } from "@/i18n/config";
import { APP_STORE_URL, WINDOWS_STORE_DEEP_LINK } from "@/lib/desktop/install-prompt";

const copy: DownloadPlatformCardsProps = {
  copy: {
    download: "Download", guide: "Installation guide", architecture: "Processor",
    macBody: "For Apple silicon and Intel.", windowsBody: "The Windows app.",
    windowsUpdates: "Automatic updates.", linuxBody: "AppImage and signed packages.",
    iosBody: "The iPhone and iPad app.", iosRequirement: "Requires iOS 16 or later.", appStoreBadge: "Download on the App Store", androidBody: "Install from Chrome.", iosTitle: "iPhone and iPad",
    androidInstall: "Install on Android",
  },
  macRelease: { arm64: ["1.2.3", "120 MB"], x64: ["1.2.3", "130 MB"] },
  linuxRelease: { arm64: ["1.2.3", "140 MB"], x64: ["1.2.3", "150 MB"] },
  mobileGuideHref: "/download/mobile-pwa",
  locale: "en",
};

const guideCopy: MobileInstallGuideCopy = {
  androidTitle: "Install minddy like an app",
  androidBody: "Install from your browser.",
  androidStepPromptTitle: "Tap Install",
  androidStepPromptBody: "Confirm the browser window.",
  androidStepMenuTitle: "If no window appears",
  androidStepMenuBody: "Open the browser menu.",
  uiShare: "Share",
  uiInstallApp: "Install app",
  uiInstall: "Install",
  uiNotNow: "Not now",
  uiSettings: "Settings",
};

function setNavigatorProbe(input: {
  userAgentDataPlatform?: string;
  platform?: string;
  userAgent?: string;
  maxTouchPoints?: number;
}) {
  Object.defineProperties(window.navigator, {
    userAgentData: {
      configurable: true,
      value: input.userAgentDataPlatform ? { platform: input.userAgentDataPlatform } : undefined,
    },
    platform: { configurable: true, value: input.platform ?? "" },
    userAgent: { configurable: true, value: input.userAgent ?? "" },
    maxTouchPoints: { configurable: true, value: input.maxTouchPoints ?? 0 },
  });
}

describe("DownloadPlatformCards", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (window as typeof window & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
      true;
    Object.defineProperty(Element.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
    Object.defineProperty(window, "matchMedia", { configurable: true, value: vi.fn(() => ({ matches: false })) });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
    delete (window as typeof window & { IS_REACT_ACT_ENVIRONMENT?: boolean })
      .IS_REACT_ACT_ENVIRONMENT;
  });

  async function render() {
    await act(async () => root.render(createElement(DownloadPlatformCards, copy)));
  }

  async function renderWithGuide(locale: Locale = "en") {
    await act(async () =>
      root.render(
        createElement(
          "div",
          null,
          createElement(DownloadPlatformCards, copy),
          createElement(MobilePwaInstallGuide, { copy: guideCopy, locale }),
        ),
      ),
    );
  }

  function card(platform: string) {
    const element = container.querySelector<HTMLElement>(`article[data-platform="${platform}"]`);
    if (!element) throw new Error(`Missing ${platform} card`);
    return element;
  }

  function chooseArch(platform: string, arch: string) {
    const trigger = card(platform).querySelector('[role="combobox"]');
    if (!trigger) throw new Error("Missing architecture choice");
    act(() => trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    const label = platform === "macos" ? (arch === "arm64" ? "Apple silicon" : "Intel") : (arch === "arm64" ? "ARM64" : "x64");
    const option = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(el => el.textContent === label);
    if (!option) throw new Error(`Missing ${label} option`);
    act(() => option.click());
  }

  it.each([
    ["macOS", "macos"], ["Windows", "windows"], ["Linux", "linux"], ["Android", "android"],
  ])("features the detected %s platform above the four other cards", async (probe, expected) => {
    setNavigatorProbe({ userAgentDataPlatform: probe });
    await render();
    expect(container.querySelectorAll("article[data-platform]")).toHaveLength(5);
    expect(container.querySelector("article")?.dataset.platform).toBe(expected);
    expect(container.querySelectorAll("article[data-featured]")).toHaveLength(1);
    expect(card(expected).dataset.featured).toBe("true");
  });

  it("features iPadOS despite its desktop-like platform string", async () => {
    setNavigatorProbe({ platform: "MacIntel", userAgent: "Mozilla/5.0 Macintosh", maxTouchPoints: 5 });
    await render();
    expect(container.querySelector("article")?.dataset.platform).toBe("ios");
  });

  it("keeps unsupported devices unfeatured and all download actions available", async () => {
    setNavigatorProbe({ platform: "FreeBSD" });
    await render();
    expect(container.querySelector("article[data-featured]")).toBeNull();
    expect(card("windows").querySelector(`a[href="${WINDOWS_STORE_DEEP_LINK}"]`)).not.toBeNull();
    expect(card("macos").querySelector('a[href="/api/desktop/download"]')).not.toBeNull();
    for (const platform of ["macos", "linux", "windows"]) {
      expect(card(platform).textContent).not.toContain("Installation guide");
    }
  });

  it("changes the Mac package and release size together when Intel is selected", async () => {
    await render();
    chooseArch("macos", "x64");
    expect(card("macos").querySelector('a[href="/api/desktop/download?arch=x64"]')).not.toBeNull();
    expect(card("macos").textContent).toContain("130 MB");
    expect(card("macos").textContent).not.toContain("120 MB");
    chooseArch("macos", "arm64");
    expect(card("macos").querySelector('a[href="/api/desktop/download"]')).not.toBeNull();
  });

  it.each(["x64", "arm64"])("offers each Linux format for %s with matching metadata", async arch => {
    await render();
    chooseArch("linux", arch);
    for (const format of ["AppImage", "deb", "rpm"]) {
      expect(card("linux").querySelector(`a[href="/api/desktop/download?platform=linux&format=${format}&arch=${arch}"]`)).not.toBeNull();
    }
    expect(card("linux").textContent).toContain(arch === "arm64" ? "140 MB" : "150 MB");
  });

  it("opens the native Android prompt once and then restores the guide fallback", async () => {
    setNavigatorProbe({ userAgentDataPlatform: "Android", userAgent: "Mozilla/5.0 Android" });
    await render();
    const prompt = vi.fn().mockResolvedValue({ outcome: "accepted", platform: "web" });
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt });
    act(() => window.dispatchEvent(event));
    const button = card("android").querySelector("button");
    expect(button?.textContent).toContain("Install on Android");
    await act(async () => button?.click());
    expect(prompt).toHaveBeenCalledOnce();
    expect(card("android").querySelector(`a[href="${copy.mobileGuideHref}"]`)).not.toBeNull();
  });

  it("does not offer a desktop PWA prompt as an Android installation", async () => {
    setNavigatorProbe({ userAgentDataPlatform: "Windows" });
    await render();
    const prompt = vi.fn();
    act(() => window.dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt })));
    expect(card("android").querySelector("button")).toBeNull();
    expect(card("android").querySelector(`a[href="${copy.mobileGuideHref}"]`)).not.toBeNull();
  });

  it("opens the Android tutorial from its card on a desktop browser", async () => {
    setNavigatorProbe({ userAgentDataPlatform: "macOS" });
    await renderWithGuide();
    act(() => card("android").querySelector<HTMLAnchorElement>(`a[href="${copy.mobileGuideHref}"]`)?.click());
    expect(container.querySelector("section#mobile-install-guide h2")?.textContent).toBe(guideCopy.androidTitle);
  });

  it.each([
    ["iPhone", { platform: "iPhone", userAgent: "Mozilla/5.0 iPhone", maxTouchPoints: 5 }],
    ["macOS", { userAgentDataPlatform: "macOS" }],
  ])("sends iPhone and iPad to the App Store, without a web-app guide, on %s", async (_name, probe) => {
    setNavigatorProbe(probe);
    await renderWithGuide();
    const badge = card("ios").querySelector<HTMLImageElement>(`a[href="${APP_STORE_URL}"] img`);
    expect(badge?.getAttribute("src")).toBe("/badges/app-store/en.svg");
    expect(badge?.alt).toBe(copy.copy.appStoreBadge);
    expect(card("ios").querySelector(`a[href="${copy.mobileGuideHref}"]`)).toBeNull();
    expect(card("ios").textContent).toContain(copy.copy.iosRequirement);
    expect(container.querySelector("section#mobile-install-guide")).toBeNull();
  });

  it("uses the current locale for the Android guide screenshot", async () => {
    setNavigatorProbe({ userAgentDataPlatform: "Android", userAgent: "Mozilla/5.0 Android" });
    await renderWithGuide("de");
    expect(Array.from(container.querySelectorAll("img")).some(image =>
      decodeURIComponent(image.getAttribute("src") ?? "").includes("heroBoard-de-light.webp"),
    )).toBe(true);
  });
});
