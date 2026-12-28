// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { DesktopUpdateStatus } from "@/lib/desktop/update-status";
import { AppUpdateAction } from "./app-update-action";

const mocks = vi.hoisted(() => ({
  bridge: null as Record<string, unknown> | null,
  web: { visible: false, refreshing: false, refresh: vi.fn(), dismiss: vi.fn() },
}));
vi.mock("@/lib/desktop/bridge", () => ({ getDesktopBridge: () => mocks.bridge }));
vi.mock("@/lib/use-new-version", () => ({ useNewVersion: () => mocks.web }));

let container: HTMLDivElement;
let root: Root;

function desktop(status: DesktopUpdateStatus, overrides: Record<string, unknown> = {}) {
  mocks.bridge = {
    onUpdateStatus: (handler: (next: DesktopUpdateStatus) => void) => {
      handler(status);
      return () => {};
    },
    installUpdate: vi.fn(),
    dismissUpdate: vi.fn(),
    openWindowsStoreUpdate: vi.fn(),
    ...overrides,
  };
  return mocks.bridge;
}

async function render() {
  await act(async () => {
    root.render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <TooltipProvider>
          <AppUpdateAction collapsed={false} compact />
        </TooltipProvider>
      </NextIntlClientProvider>,
    );
  });
}
const buttons = () => [...document.querySelectorAll("button")].map((button) => button.textContent);
const click = async (label: string) => {
  const target = [...document.querySelectorAll("button")].findLast((button) => button.textContent === label);
  if (!target) throw new Error(`No button “${label}”`);
  await act(async () => target.click());
};

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  mocks.web = { visible: false, refreshing: false, refresh: vi.fn(), dismiss: vi.fn() };
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe("AppUpdateAction", () => {
  it("puts an update of the app off, or leaves the version out", async () => {
    const bridge = desktop({ state: "ready", version: "0.70.0" });
    await render();
    await click("Update");
    await click("Later");
    expect(bridge.dismissUpdate).toHaveBeenLastCalledWith("later");
    await click("Update");
    await click("Skip this version");
    expect(bridge.dismissUpdate).toHaveBeenLastCalledWith("skip");
    expect(bridge.installUpdate).not.toHaveBeenCalled();
  });

  it("keeps Cancel in a shell that cannot put an update off", async () => {
    desktop({ state: "ready", version: "0.70.0" }, { dismissUpdate: undefined });
    await render();
    await click("Update");
    expect(buttons()).toContain("Cancel");
    expect(buttons()).not.toContain("Skip this version");
  });

  it("names the update being installed, with nothing to press", async () => {
    desktop({ state: "installing", version: "0.70.0" });
    await render();
    expect(container.textContent).toContain("Installing version 0.70.0…");
    expect(container.querySelector("button")?.getAttribute("aria-disabled")).toBe("true");
  });

  it("hides the Microsoft Store reminder without offering to skip its version", async () => {
    const bridge = desktop({ state: "idle" }, {
      onWindowsStoreUpdateStatus: (handler: (available: boolean) => void) => {
        handler(true);
        return () => {};
      },
    });
    await render();
    await click("Update");
    expect(buttons()).not.toContain("Skip this version");
    await click("Later");
    expect(bridge.dismissUpdate).toHaveBeenCalledWith("later");
    expect(bridge.openWindowsStoreUpdate).not.toHaveBeenCalled();
  });

  it("puts a refresh of the web app off until the next deployment", async () => {
    mocks.bridge = null;
    mocks.web.visible = true;
    await render();
    await click("Refresh");
    await click("Later");
    expect(mocks.web.dismiss).toHaveBeenCalledOnce();
    expect(mocks.web.refresh).not.toHaveBeenCalled();
  });
});
